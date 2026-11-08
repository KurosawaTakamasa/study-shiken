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
  type BatchGetCommandOutput,
} from "@aws-sdk/lib-dynamodb";

import type { EntitlementLike } from "../../../shared/entitlement";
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
  minutes: number;
  questionIds: string[];
  isFree: boolean;
};

/** セットを1件読む。なければ undefined */
export async function getExamSet(setId: string): Promise<ExamSetItem | undefined> {
  const res = await ddb.send(new GetCommand({ TableName: tableName("TABLE_EXAM_SET"), Key: { id: setId } }));
  return res.Item as ExamSetItem | undefined;
}

/**
 * 何件かの項目を、id の順番どおりに読む（BatchGet ＝ まとめて読む命令）。
 * BatchGet は1回に100件までで、読めなかった分（UnprocessedKeys）が返ることもあるので、
 * 読み終わるまでくり返します。1件でも見つからなければエラーにします（データの誤り）。
 */
async function batchGetInOrder(table: string, ids: string[]): Promise<Record<string, unknown>[]> {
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
  return ids.map((id) => {
    const item = found.get(id);
    if (!item) throw new Error(`問題 ${id} が見つかりません`);
    return item;
  });
}

/**
 * 問題の本文を、出題順に読む。
 * DynamoDB の項目には、Amplify が付ける createdAt・updatedAt・__typename なども入っているので、
 * 画面に返す項目だけを取り出します（余計なものを返さないため）。
 */
export async function getBodies(ids: string[]): Promise<QuestionBody[]> {
  const items = await batchGetInOrder(tableName("TABLE_QUESTION"), ids);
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

/**
 * 利用者の権利（Entitlement）を読む。まだ一度も購入していなければ null。
 * Entitlement の id は、利用者の sub そのもの（02-data-model.md 2-1）。
 */
export async function getEntitlement(sub: string): Promise<EntitlementLike> {
  const res = await ddb.send(new GetCommand({ TableName: tableName("TABLE_ENTITLEMENT"), Key: { id: sub } }));
  return (res.Item as EntitlementLike) ?? null;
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
