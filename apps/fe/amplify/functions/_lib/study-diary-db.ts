/*
  ================================================================
  学習日記（M15）の DynamoDB の読み書き
  ================================================================
  Lambda getStudyDiary（読む）と saveStudyDiary（書く・消す）が使う、テーブルの読み書きをまとめています。
  入力の検査や日ごとの集計など「DB に触れない計算」は shared/study-diary.ts にあり、ここは読み書きだけです
  （計算を DB から分けておくと、単体テストで確かめられるため）。

  テーブル名は、amplify/backend.ts が環境変数で渡します。
    TABLE_STUDY_DIARY    … StudyDiary（getStudyDiary は読むだけ、saveStudyDiary は読み書き）
    TABLE_ANSWER_HISTORY … AnswerHistory（getStudyDiary が読むだけ）
  権限も backend.ts で、その関数が使うテーブル（と索引）にだけ付けています（最小権限の原則）。

  ■ ExpressionAttributeNames（#名前）を使う理由
    "date" は DynamoDB の予約語（命令の中で特別な意味を持つ言葉）なので、式の中にそのまま書くとエラーになります。
    そこで #d という仮の名前を使い、ExpressionAttributeNames で「#d は date のこと」と教えます。
    "__typename" のような記号を含む名前も、同じように #typename で置き換えます。
*/

import { DeleteCommand, QueryCommand, UpdateCommand, type QueryCommandOutput } from "@aws-sdk/lib-dynamodb";

import { USER_ID_INDEX } from "../../../shared/account-deletion";
import { diaryId, toDiaryEntry, type DiaryEntry, type DiaryInput } from "../../../shared/study-diary";
import { ddb, tableName } from "./db";

/**
 * AnswerHistory の「userId ＋ answeredAt」の索引（GSI）の名前。
 * 1問ずつモード（_lib/db.ts の listHistory）や退会と同じ索引で、名前は shared/account-deletion.ts の一覧から取ります。
 */
const HISTORY_BY_USER_INDEX = USER_ID_INDEX.AnswerHistory;

/** StudyDiary の「userId ＋ date」の索引（GSI）の名前 */
const DIARY_BY_USER_INDEX = USER_ID_INDEX.StudyDiary;

/**
 * 本人の日記のうち、日付が first〜last（両端を含む）のものをすべて読む。
 * Query（索引の「この値」に当てはまる項目を読む命令）は1回で読める量に上限があるので、
 * 続き（LastEvaluatedKey）がなくなるまでくり返します。1か月分は多くても31件ですが、念のためです。
 *
 * @param sub 本人の sub（event.identity から取り出したもの。画面から届いた値は使わない）
 * @param firstDate 最初の日 "YYYY-MM-DD"
 * @param lastDate 最後の日 "YYYY-MM-DD"
 * @returns 日記（日付の古い順。索引の並べ替えの項目が date なので、DynamoDB が日付の順に返す）
 */
export async function listDiaryEntries(sub: string, firstDate: string, lastDate: string): Promise<DiaryEntry[]> {
  const entries: DiaryEntry[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_STUDY_DIARY"),
        IndexName: DIARY_BY_USER_INDEX,
        // BETWEEN ＝ 両端を含む範囲。"YYYY-MM-DD" は文字の順がそのまま日付の順なので、文字のまま範囲を指定できる
        KeyConditionExpression: "userId = :sub AND #d BETWEEN :first AND :last",
        ExpressionAttributeNames: { "#d": "date" },
        ExpressionAttributeValues: { ":sub": sub, ":first": firstDate, ":last": lastDate },
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) entries.push(toDiaryEntry(item));
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return entries;
}

/**
 * 本人の解答の記録のうち、answeredAt が fromIso〜lastIso（両端を含む）のものを読む。
 * 日ごとの数を数えるのに要るのは「いつ解いたか」と「正解か」だけなので、
 * ProjectionExpression（読む項目を絞る指定）で answeredAt と correct だけを読みます（読む量と費用を減らすため）。
 *
 * @param sub 本人の sub
 * @param fromIso 範囲の始まり（ISO 形式の UTC の時刻）
 * @param lastIso 範囲の終わり（含む。shared/study-diary.ts の monthRange の lastIso）
 * @returns { answeredAt, correct } の一覧
 */
export async function listAnswerTimes(
  sub: string,
  fromIso: string,
  lastIso: string,
): Promise<{ answeredAt: string; correct: boolean }[]> {
  const rows: { answeredAt: string; correct: boolean }[] = [];
  let startKey: QueryCommandOutput["LastEvaluatedKey"];
  do {
    const res: QueryCommandOutput = await ddb.send(
      new QueryCommand({
        TableName: tableName("TABLE_ANSWER_HISTORY"),
        IndexName: HISTORY_BY_USER_INDEX,
        KeyConditionExpression: "userId = :sub AND answeredAt BETWEEN :from AND :to",
        ExpressionAttributeValues: { ":sub": sub, ":from": fromIso, ":to": lastIso },
        ProjectionExpression: "answeredAt, correct",
        ExclusiveStartKey: startKey,
      }),
    );
    for (const item of res.Items ?? []) {
      rows.push({ answeredAt: String(item.answeredAt), correct: item.correct === true });
    }
    startKey = res.LastEvaluatedKey;
  } while (startKey);
  return rows;
}

/**
 * その日の日記を丸ごと置き換える（なければ作る）。
 *
 * UpdateCommand ＝ 項目がなければ新しく作り、あれば指定した項目だけを書き換える DynamoDB の命令。
 *   SET 名前 = 値            … 項目に値を入れる
 *   REMOVE 名前              … 項目を消す（空にした項目は、null を入れずに項目ごと消して「書いていない」状態に戻す）
 *   if_not_exists(名前, 値)  … その項目がまだないときだけ値を入れる（初めて作るときだけ付けたいもの）
 * createdAt・__typename は、画面が AppSync 経由で読むときに Amplify が「必ずある」と前提にしている項目なので、
 * Lambda で書くときも付けます（update-my-settings/handler.ts と同じ書き方）。
 *
 * ConditionExpression（この条件に合うときだけ書く）で「まだないか、本人のもの」に限ります。
 * id に本人の sub が入っているので、ほかの人の日記に当たることはふつうありませんが、
 * 万一のときにも他人の項目を書き換えないための、念のための守りです。
 *
 * @param sub 本人の sub
 * @param input parseDiaryInput で確かめた値（isEmpty でないもの）
 * @returns 保存したあとの日記
 */
export async function putDiaryEntry(sub: string, input: DiaryInput): Promise<DiaryEntry> {
  const now = new Date().toISOString();
  const sets = [
    "userId = :sub",
    "#d = :date",
    "updatedAt = :now",
    "createdAt = if_not_exists(createdAt, :now)",
    "#typename = if_not_exists(#typename, :typename)",
  ];
  const removes: string[] = [];
  const values: Record<string, unknown> = {
    ":sub": sub,
    ":date": input.date,
    ":now": now,
    ":typename": "StudyDiary",
  };

  // 値のある項目は SET、空（null）の項目は REMOVE（丸ごと置き換えるので、前に書いた値を残さない）
  const fields = { minutes: input.minutes, mood: input.mood, memo: input.memo };
  for (const [name, value] of Object.entries(fields)) {
    if (value === null) {
      removes.push(name);
    } else {
      sets.push(`${name} = :${name}`);
      values[`:${name}`] = value;
    }
  }
  const remove = removes.length > 0 ? ` REMOVE ${removes.join(", ")}` : "";

  const res = await ddb.send(
    new UpdateCommand({
      TableName: tableName("TABLE_STUDY_DIARY"),
      Key: { id: diaryId(sub, input.date) },
      UpdateExpression: `SET ${sets.join(", ")}${remove}`,
      ConditionExpression: "attribute_not_exists(id) OR userId = :sub",
      ExpressionAttributeNames: { "#d": "date", "#typename": "__typename" },
      ExpressionAttributeValues: values,
      // ALL_NEW ＝ 書き換えたあとの項目全体を、結果として返してもらう指定（読み直さずに画面へ返せる）
      ReturnValues: "ALL_NEW",
    }),
  );
  return toDiaryEntry(res.Attributes ?? {});
}

/**
 * その日の日記を消す（時間・気分・メモが全部空で保存したとき）。
 * もともとないときに消しても、エラーにはなりません（DeleteCommand は、ない項目を消しても成功する）。
 * 条件の意味は putDiaryEntry と同じです（本人のものでない項目は消さない）。
 *
 * @param sub 本人の sub
 * @param date 日本の日付 "YYYY-MM-DD"
 */
export async function deleteDiaryEntry(sub: string, date: string): Promise<void> {
  await ddb.send(
    new DeleteCommand({
      TableName: tableName("TABLE_STUDY_DIARY"),
      Key: { id: diaryId(sub, date) },
      ConditionExpression: "attribute_not_exists(id) OR userId = :sub",
      ExpressionAttributeValues: { ":sub": sub },
    }),
  );
}
