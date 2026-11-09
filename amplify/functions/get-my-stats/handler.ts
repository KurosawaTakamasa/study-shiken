/*
  ================================================================
  Lambda getMyStats：マイページの成績を返す（ログインしている人）
  ================================================================
  だれが呼べるか：ログインしている人（無料会員・有料会員とも）
  受け取るもの：なし（「だれの成績か」は event.identity の sub で決める）
  返すもの（shared/types/mypage.ts の MyStats）：
    premium       … 今、有料会員か（サーバーで確かめたもの）
    attempts      … 受験の履歴（新しい順）。無料会員は直近1回だけ
    mockTrend     … 模擬試験の得点の推移（古い順）
    bySubCategory … 細かい分野別の正答率（苦手な順）
    byDifficulty  … 難易度別の正答率（苦手な順）
    wrong         … 間違えた問題の一覧
    answeredCount … これまでに解いた問題の数（のべ）

  ■ 無料会員と有料会員の違い（docs/spec/03-features.md 4-2）
    無料会員には、直近1回の受験だけを返し、ほかは空にします。
    画面で「隠す」だけにすると、開発者ツールで通信の中身を見れば全部見えてしまうので、
    有料会員かどうかの判定はこの Lambda（サーバー側）で行い、そもそも返さないようにしています
    （CLAUDE.md の「絶対に守るルール」2）。

  ■ 読まないもの
    正解・解説（QuestionKey）は読みません。成績の集計には、解答の記録（AnswerHistory）にある
    「正解したかどうか」だけで足りるからです。この関数には QuestionKey のテーブルを読む権限も
    付けていません（amplify/backend.ts）。
*/

import type { QueryCommandOutput, ScanCommandOutput } from "@aws-sdk/lib-dynamodb";
import { QueryCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";

import { isPremium } from "../../../shared/entitlement";
import type { ExamMode } from "../../../shared/grading";
import { tallyAnswers, wrongQuestions } from "../../../shared/my-stats";
import type { QuestionMeta } from "../../../shared/single-mode";
import type { AttemptRow, MyStats } from "../../../shared/types/mypage";
import type { Schema } from "../../data/resource";
import { ddb, getEntitlement, getExamSet, listHistory, tableName } from "../_lib/db";
import { requireSub } from "../_lib/identity";

/**
 * Attempt の「userId ＋ submittedAt」の GSI の名前。
 * GSI（グローバルセカンダリインデックス）＝ id 以外の項目で検索できるようにする、テーブルの索引。
 * 名前は Amplify が data/resource.ts の secondaryIndexes から自動で付けたもの。
 * この索引への Query の権限は、amplify/backend.ts で付けています。
 */
const ATTEMPT_BY_USER_INDEX = "attemptsByUserIdAndSubmittedAt";

/** DynamoDB に保存されている受験（Attempt）のうち、この関数で読む項目 */
type AttemptItem = {
  id: string;
  setId: string;
  mode: ExamMode;
  correctCount: number;
  total: number;
  score?: number | null;
  durationSec: number;
  submittedAt: string;
};

export const handler: Schema["getMyStats"]["functionHandler"] = async (event) => {
  // 本人の sub を取り出す（ゲストならここでエラー）。画面から届く値ではなく、AppSync が入れた値を使う
  const sub = requireSub(event.identity);
  const premium = isPremium(await getEntitlement(sub), new Date());

  // 無料会員は直近1回しか見せないので、1件だけ読む（読む量と、セット名を調べる回数を減らすため）
  const attempts = await listAttemptRows(sub, premium ? undefined : 1);

  if (!premium) {
    /*
      無料会員：直近1回の受験だけを返す（03-features.md 4-2）。
      解答の記録の集計（苦手分野・間違えた問題）は有料会員の機能なので、読むこともしません
      （読まなければ、返してしまう心配もなく、DynamoDB の読み込みの費用もかからないため）。
    */
    const stats: MyStats = {
      premium: false,
      attempts: attempts.slice(0, 1),
      mockTrend: [],
      bySubCategory: [],
      byDifficulty: [],
      wrong: [],
      answeredCount: 0,
    };
    return stats;
  }

  // 有料会員：解答の記録と問題の分類を、同時に読む（Promise.all ＝ 両方が終わるのを待つ。順に待つより速い）
  const [history, metas] = await Promise.all([listHistory(sub), listQuestionMetasWithTheme()]);
  const { bySubCategory, byDifficulty } = tallyAnswers(history, metas);

  const stats: MyStats = {
    premium: true,
    attempts,
    mockTrend: mockTrendOf(attempts),
    bySubCategory,
    byDifficulty,
    wrong: wrongQuestions(history, metas),
    answeredCount: history.length,
  };
  return stats;
};

/**
 * 本人の受験をすべて、新しい順に読み、画面に出す形（AttemptRow）にする。
 *
 * GSI で userId を指定して Query します。ScanIndexForward: false は「並べ替えのキー（submittedAt）の
 * 大きい順＝新しい順」に読む指定です。Query は1回で読める量に上限（1MB）があるので、
 * 続き（LastEvaluatedKey）がなくなるまでくり返します（ページ送り）。
 *
 * @param sub 本人の sub（event.identity から取り出したもの）
 * @param limit 読む件数の上限（省略したらすべて）。無料会員は 1
 * @returns 受験の一覧（新しい順）
 */
async function listAttemptRows(sub: string, limit?: number): Promise<AttemptRow[]> {
  const items: AttemptItem[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_ATTEMPT"),
        IndexName: ATTEMPT_BY_USER_INDEX,
        KeyConditionExpression: "userId = :sub",
        ExpressionAttributeValues: { ":sub": sub },
        ScanIndexForward: false,
        /*
          必要な項目だけを取り出す。mode・total などは DynamoDB の「予約語」（命令の中で特別な意味を持つ言葉）
          に当たるため、そのまま書くとエラーになります。#名前 と書いて、ExpressionAttributeNames で
          本当の項目名に置き換えます（予約語かどうかを気にしなくてよいように、すべて置き換えています）。
        */
        ProjectionExpression: "#id, #setId, #mode, #correctCount, #total, #score, #durationSec, #submittedAt",
        ExpressionAttributeNames: {
          "#id": "id",
          "#setId": "setId",
          "#mode": "mode",
          "#correctCount": "correctCount",
          "#total": "total",
          "#score": "score",
          "#durationSec": "durationSec",
          "#submittedAt": "submittedAt",
        },
        ExclusiveStartKey: startKey,
        ...(limit ? { Limit: limit } : {}),
      }),
    );
    for (const item of res.Items ?? []) items.push(item as AttemptItem);
    startKey = res.LastEvaluatedKey;
  } while (startKey && !(limit && items.length >= limit));

  const titles = await setTitles(items.map((a) => a.setId));

  return items.map((a) => ({
    attemptId: a.id,
    setId: a.setId,
    title: titles.get(a.setId) ?? a.setId,
    mode: a.mode,
    correctCount: a.correctCount,
    total: a.total,
    score: typeof a.score === "number" ? a.score : null,
    durationSec: a.durationSec,
    submittedAt: a.submittedAt,
  }));
}

/**
 * セットIDごとの、セット名（title）を読む。
 * 同じセットを何回も受験していることが多いので、重複を除いて、セットごとに1回だけ読みます。
 * セットが見つからない（削除された）ときは Map に入れず、呼んだ側で setId を代わりに使います。
 *
 * @param setIds 受験したセットのID（重複あり）
 * @returns セットID → セット名
 */
async function setTitles(setIds: readonly string[]): Promise<Map<string, string>> {
  const unique = [...new Set(setIds)];
  const sets = await Promise.all(unique.map((id) => getExamSet(id)));
  const titles = new Map<string, string>();
  for (const set of sets) {
    if (set) titles.set(set.id, set.title);
  }
  return titles;
}

/**
 * 模擬試験の得点の推移を作る（グラフ用に、古い順）。
 * 練習（practice）は得点がないので入れません。
 *
 * @param attempts 受験の一覧（新しい順）
 * @returns 模擬試験の受験の、得点とセット名（古い順）
 */
function mockTrendOf(attempts: readonly AttemptRow[]): MyStats["mockTrend"] {
  return attempts
    .filter((a): a is AttemptRow & { score: number } => a.mode === "mock" && a.score !== null)
    .map((a) => ({ attemptId: a.attemptId, submittedAt: a.submittedAt, score: a.score, title: a.title }))
    .reverse(); // 新しい順で読んだので、逆にして古い順にする
}

/**
 * すべての問題の「分類とテーマ」を読む（苦手分野の集計と、間違えた問題の一覧に使う）。
 *
 * _lib/db.ts の listQuestionMetas と同じく Scan（テーブルを端から端まで読む命令）で読みますが、
 * 間違えた問題の一覧にテーマ（theme）を出すため、theme も取り出します。
 * 本文（blocks）は大きいので取り出しません（Lambda に届くデータを小さくするため）。
 *
 * @returns 問題の id・分野・細かい分野・難易度・テーマ（id の順）
 */
async function listQuestionMetasWithTheme(): Promise<(QuestionMeta & { theme: string })[]> {
  const metas: (QuestionMeta & { theme: string })[] = [];
  let startKey: ScanCommandOutput["LastEvaluatedKey"];
  do {
    const res: ScanCommandOutput = await ddb.send(
      new ScanCommand({
        TableName: tableName("TABLE_QUESTION"),
        // 予約語を避けるため、すべて #名前 で書く（listAttemptRows の説明と同じ）
        ProjectionExpression: "#id, #category, #subCategory, #difficulty, #theme",
        ExpressionAttributeNames: {
          "#id": "id",
          "#category": "category",
          "#subCategory": "subCategory",
          "#difficulty": "difficulty",
          "#theme": "theme",
        },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) metas.push(item as QuestionMeta & { theme: string });
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  // Scan の順番は決まっていないので、ID の順に並べ直す（返す順番を毎回同じにするため）
  return metas.sort((a, b) => a.id.localeCompare(b.id));
}
