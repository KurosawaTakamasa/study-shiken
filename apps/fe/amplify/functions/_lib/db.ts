/*
  ================================================================
  Lambda で共通に使う、DynamoDB の読み書き
  ================================================================
  どの Lambda からも使う「テーブルからセット・問題・正解・権利を読む」処理をまとめています。
  （_lib は Lambda 関数ではなく、関数から読み込まれる部品です。名前の先頭の _ はその印）

  テーブルの名前は、amplify/backend.ts が環境変数（process.env.TABLE_〜）で渡します。
  権限も backend.ts で、その関数が使うテーブルにだけ付けているので、
  使ってよくないテーブルを読もうとすると、AWS が拒否します（最小権限の原則）。

  DynamoDBDocumentClient ＝ DynamoDB を「ふつうの JavaScript のオブジェクト」で読み書きできるようにする道具。
  これを使わないと、{ S: "文字" } のような DynamoDB 独特の形で書く必要があります。
*/

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  BatchGetCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  UpdateCommand,
  type BatchGetCommandOutput,
  type QueryCommandOutput,
  type ScanCommandOutput,
} from "@aws-sdk/lib-dynamodb";

import type { ExamMode } from "../../../shared/grading";
import type { HistoryRow, QuestionMeta } from "../../../shared/single-mode";
import type { Choice, QuestionBody, QuestionKey } from "../../../shared/types/question";

/*
  クライアント（DynamoDB に接続する道具）は、関数の外で1回だけ作ります。
  Lambda は同じ実行環境を何回か使い回すので、外で作っておくと2回目以降の呼び出しが速くなります。
  removeUndefinedValues：値が undefined の項目は保存しない（undefined のままだとエラーになるため）
*/
export const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

/**
 * 環境変数からテーブル名を取り出す。設定されていなければ、すぐにエラーにする
 * （設定漏れのまま動いて、別のところで分かりにくいエラーになるのを防ぐため）。
 *
 * @param name 環境変数の名前（例："TABLE_QUESTION"）
 */
export function tableName(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`環境変数 ${name}（テーブル名）が設定されていません`);
  return value;
}

/** DynamoDB に保存されているセット（ExamSet）の項目 */
export type ExamSetItem = {
  id: string;
  mode: "mock" | "practice";
  number: number;
  title: string;
  minutes: number | null; // 標準の試験時間。練習は制限なしなので null
  questionIds: string[];
  isFree: boolean; // 有料プランがあったころの「無料セットか」。今はすべて無料なので使っていない
};

/** セットを1件読む。なければ undefined */
export async function getExamSet(setId: string): Promise<ExamSetItem | undefined> {
  const res = await ddb.send(new GetCommand({ TableName: tableName("TABLE_EXAM_SET"), Key: { id: setId } }));
  return res.Item as ExamSetItem | undefined;
}

/**
 * 模擬試験の回の ID と名前だけを、第1回から順に読む（入口のマイページの「次にやること」で、まだ受けていない回を選ぶため）。
 *
 * セットは50件ほどなので Scan（テーブルを端から端まで読む命令）で読み、模擬試験だけを残します。
 * 問題の ID の一覧（questionIds）は要らないので取り出しません（Lambda に届くデータを小さくするため）。
 * mode・number は DynamoDB の予約語なので、#名前 で書きます（listOwnAttempts の説明と同じ）。
 *
 * @returns 模擬試験の回（第1回から）
 */
export async function listMockSetRefs(): Promise<{ id: string; title: string }[]> {
  const sets: Pick<ExamSetItem, "id" | "mode" | "number" | "title">[] = [];
  let startKey: ScanCommandOutput["LastEvaluatedKey"];
  do {
    const res: ScanCommandOutput = await ddb.send(
      new ScanCommand({
        TableName: tableName("TABLE_EXAM_SET"),
        ProjectionExpression: "#id, #mode, #number, #title",
        ExpressionAttributeNames: { "#id": "id", "#mode": "mode", "#number": "number", "#title": "title" },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) sets.push(item as Pick<ExamSetItem, "id" | "mode" | "number" | "title">);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  // Scan の順番は決まっていないので、第1回から並べ直す
  return sets
    .filter((s) => s.mode === "mock")
    .sort((a, b) => a.number - b.number)
    .map((s) => ({ id: s.id, title: s.title }));
}

/** DynamoDB に保存されている受験（Attempt）のうち、マイページで読む項目 */
export type AttemptItem = {
  id: string;
  setId: string;
  mode: ExamMode;
  correctCount: number;
  total: number;
  score?: number | null; // 模擬試験の得点（練習は入っていない）
  durationSec: number;
  submittedAt: string;
};

/**
 * Attempt の「userId ＋ submittedAt」の GSI の名前。
 * GSI（グローバルセカンダリインデックス）＝ id 以外の項目で検索できるようにする、テーブルの索引。
 * 名前は Amplify が data/resource.ts の secondaryIndexes から自動で付けたもの。
 * この索引への Query の権限は、amplify/backend.ts で、使う関数（getMyStats・getPortalOverview）にだけ付けています。
 */
const ATTEMPT_BY_USER_INDEX = "attemptsByUserIdAndSubmittedAt";

/**
 * 本人の受験をすべて、新しい順に読む（基本情報のマイページ getMyStats と、入口のマイページ getPortalOverview で使う）。
 *
 * GSI で userId を指定して Query します。ScanIndexForward: false は「並べ替えのキー（submittedAt）の
 * 大きい順＝新しい順」に読む指定です。Query は1回で読める量に上限（1MB）があるので、
 * 続き（LastEvaluatedKey）がなくなるまでくり返します（ページ送り）。
 *
 * @param sub 本人の sub（event.identity から取り出したもの。画面から届いた値は使わない）
 * @returns 受験の一覧（新しい順）
 */
export async function listOwnAttempts(sub: string): Promise<AttemptItem[]> {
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
      }),
    );
    for (const item of res.Items ?? []) items.push(item as AttemptItem);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return items;
}

/**
 * 何件かの項目を、id の順番どおりに読む（BatchGet ＝ まとめて読む命令）。
 * BatchGet は1回に100件までで、読めなかった分（UnprocessedKeys）が返ることもあるので、
 * 読み終わるまでくり返します。1件でも見つからなければエラーにします（データの誤り）。
 * ただし allowMissing が true なら、見つからないものは飛ばします（解き直しの対象が、
 * プールから外した問題だった場合など、なくてもおかしくない場面で使う）。
 */
async function batchGetInOrder(
  table: string,
  ids: string[],
  allowMissing = false,
): Promise<Record<string, unknown>[]> {
  const found = new Map<string, Record<string, unknown>>();
  for (let i = 0; i < ids.length; i += 100) {
    let keys: Record<string, unknown>[] | undefined = ids.slice(i, i + 100).map((id) => ({ id }));
    for (let tries = 0; keys && keys.length > 0 && tries < 5; tries++) {
      const res: BatchGetCommandOutput = await ddb.send(
        new BatchGetCommand({ RequestItems: { [table]: { Keys: keys } } }),
      );
      for (const item of res.Responses?.[table] ?? []) found.set(item.id as string, item);
      keys = res.UnprocessedKeys?.[table]?.Keys;
    }
  }
  return ids.flatMap((id) => {
    const item = found.get(id);
    if (!item) {
      if (allowMissing) return [];
      throw new Error(`問題 ${id} が見つかりません`);
    }
    return [item];
  });
}

/**
 * 問題の本文を、出題順に読む。
 * DynamoDB の項目には、Amplify が付ける createdAt・updatedAt・__typename なども入っているので、
 * 画面に返す項目だけを取り出します（余計なものを返さないため）。
 *
 * @param ids 問題IDの一覧（この順で返す）
 * @param allowMissing true なら、見つからない問題は飛ばす（省略時は見つからなければエラー）
 */
export async function getBodies(ids: string[], allowMissing = false): Promise<QuestionBody[]> {
  const items = await batchGetInOrder(tableName("TABLE_QUESTION"), ids, allowMissing);
  return items.map((q) => ({
    id: q.id,
    source: q.source,
    category: q.category,
    subCategory: q.subCategory,
    difficulty: q.difficulty,
    theme: q.theme,
    blocks: q.blocks,
    optionCount: q.optionCount,
    status: q.status,
  })) as QuestionBody[];
}

/**
 * 正解・解説を、出題順に読む。
 * これを呼んでよいのは「採点が終わって、見てよいと分かったあと」だけです（CLAUDE.md の「絶対に守るルール」1）。
 */
export async function getKeys(ids: string[]): Promise<QuestionKey[]> {
  const items = await batchGetInOrder(tableName("TABLE_QUESTION_KEY"), ids);
  return items.map((k) => ({
    id: k.id,
    answer: k.answer,
    aim: k.aim,
    expl: k.expl,
    choiceNotes: k.choiceNotes,
    ...(k.traceTable ? { traceTable: k.traceTable } : {}),
  })) as QuestionKey[];
}

/** DynamoDB に保存されている解答セッション（ExamSession）の項目 */
export type ExamSessionItem = {
  id: string;
  userId: string;
  setId: string;
  mode: "mock" | "practice";
  startedAt: string;
  minutes: number | null;
  deadline: string | null;
  answers: (Choice | null)[];
  flags: boolean[];
  current: number;
  status: "in_progress" | "submitted";
};

/**
 * 本人の解答セッションを読む。
 * 見つからないときと、他人のセッションのときは、どちらも undefined を返します。
 * 「他人のものです」と区別して答えると、そのIDのセッションが存在することが分かってしまうためです。
 *
 * @param sessionId セッションID（画面から届いた値）
 * @param sub 呼んだ人の sub（event.identity から取り出したもの）
 */
export async function getOwnSession(sessionId: string, sub: string): Promise<ExamSessionItem | undefined> {
  const res = await ddb.send(new GetCommand({ TableName: tableName("TABLE_EXAM_SESSION"), Key: { id: sessionId } }));
  const item = res.Item as ExamSessionItem | undefined;
  return item && item.userId === sub ? item : undefined;
}

/**
 * Amplify Data のモデルのテーブルに、1件書き込む。
 *
 * 画面が AppSync 経由で読むとき、Amplify は createdAt・updatedAt・__typename があることを前提にしています
 * （createdAt などは「必ずある」項目として定義されている）。Lambda が直接書くときも、これらを付けます。
 *
 * @param table テーブル名
 * @param typename モデルの名前（例："Attempt"）
 * @param item 書き込む項目（id を含む）
 * @param condition 条件つきの書き込み（例：同じ id がまだないときだけ書く）。省略できる
 */
export async function putModelItem(
  table: string,
  typename: string,
  item: Record<string, unknown>,
  condition?: string,
): Promise<void> {
  const now = new Date().toISOString();
  await ddb.send(
    new PutCommand({
      TableName: table,
      Item: { createdAt: now, ...item, updatedAt: now, __typename: typename },
      ...(condition ? { ConditionExpression: condition } : {}),
    }),
  );
}

/**
 * すべての問題の「分類」だけを読む（1問ずつモードの絞り込みに使う）。
 *
 * Scan（テーブルを端から端まで読む命令）で、ProjectionExpression により id・分野・細かい分野・難易度だけを
 * 取り出します。本文（blocks）まで返すと、Lambda に届くデータが大きくなるためです。
 * ただし、DynamoDB の読み込みの料金は「項目全体の大きさ」で決まるので、料金は本文ごと読むのと同じです。
 * 問題は200問ほどなので、1回あたりの費用はごくわずかです（増えてきたら、分類だけの一覧を別に持つ）。
 */
export async function listQuestionMetas(): Promise<QuestionMeta[]> {
  const metas: QuestionMeta[] = [];
  let startKey: ScanCommandOutput["LastEvaluatedKey"];
  do {
    const res: ScanCommandOutput = await ddb.send(
      new ScanCommand({
        TableName: tableName("TABLE_QUESTION"),
        ProjectionExpression: "id, category, subCategory, difficulty",
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) metas.push(item as QuestionMeta);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  // Scan の順番は決まっていないので、ID の順に並べ直す（出す順番を毎回同じにするため）
  return metas.sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * AnswerHistory の「userId ＋ answeredAt」の GSI の名前。
 * GSI（グローバルセカンダリインデックス）＝ id 以外の項目で検索できるようにする、テーブルの索引。
 * 名前は Amplify が data/resource.ts の secondaryIndexes から自動で付けたもの。
 */
const HISTORY_BY_USER_INDEX = "answerHistoriesByUserIdAndAnsweredAt";

/**
 * その人の解答の記録をすべて読む（GSI で userId を指定して Query する）。
 * Query は1回で読める量に上限があるので、続き（LastEvaluatedKey）がなくなるまでくり返します。
 *
 * @param sub 本人の sub（event.identity から取り出したもの。画面から届いた値は使わない）
 */
export async function listHistory(sub: string): Promise<HistoryRow[]> {
  const rows: HistoryRow[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_ANSWER_HISTORY"),
        IndexName: HISTORY_BY_USER_INDEX,
        KeyConditionExpression: "userId = :sub",
        ExpressionAttributeValues: { ":sub": sub },
        /*
          mode は、マイページの「1問ずつの記録」（getMyStats。2026-11-30）で、1問ずつの解答だけを数えるために読む。
          MODE は DynamoDB の予約語なので、#mode と別名で書く（予約語をそのまま書くとエラーになる）
        */
        ProjectionExpression: "id, questionId, correct, answeredAt, overcome, #mode",
        ExpressionAttributeNames: { "#mode": "mode" },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) rows.push(item as HistoryRow);
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return rows;
}

/**
 * 解答の記録を「克服済み」（overcome = true）にする。
 * 条件「userId が本人」を付けているのは、万一ほかの人の記録の id が混ざっても書き換えないため。
 *
 * @param ids 書き換える記録の id
 * @param sub 本人の sub
 */
export async function markOvercome(ids: readonly string[], sub: string): Promise<void> {
  const now = new Date().toISOString();
  for (const id of ids) {
    await ddb.send(
      new UpdateCommand({
        TableName: tableName("TABLE_ANSWER_HISTORY"),
        Key: { id },
        UpdateExpression: "SET overcome = :t, updatedAt = :u",
        ConditionExpression: "userId = :sub",
        ExpressionAttributeValues: { ":t": true, ":u": now, ":sub": sub },
      }),
    );
  }
}

/**
 * 問題がプールにあるかを確かめる（誤り報告・評価〈M10〉で、ありもしない問題IDの記録を作らないため）。
 * 本文は要らないので、ProjectionExpression で id だけを読みます。
 *
 * @param questionId 問題ID（画面から届いた値）
 * @returns あれば true
 */
export async function questionExists(questionId: string): Promise<boolean> {
  const res = await ddb.send(
    new GetCommand({ TableName: tableName("TABLE_QUESTION"), Key: { id: questionId }, ProjectionExpression: "id" }),
  );
  return !!res.Item;
}
