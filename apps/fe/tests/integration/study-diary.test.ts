/*
  ================================================================
  学習日記（M15）の API のテスト（sandbox の本物のバックエンドに対して行う）── npm run test:authz
  ================================================================
  docs/spec/03-features.md 11章と、08-roadmap.md の M15 の完了条件を、本物の Lambda（getStudyDiary・saveStudyDiary）と
  DynamoDB（StudyDiary）で確かめます。入力の検査の細かい場合分けは shared/study-diary.test.ts（単体テスト）で
  確かめているので、ここでは「サーバーでも本当に断られるか」「本人の分しか読み書きできないか」を中心に確かめます。

    1. 本人が保存して読み直せる。同じ日をもう一度保存しても1件のまま（上書き）。過去の日も書き直せる
    2. 範囲の外の値（時間 1441・-1・1.5、1001文字のメモ、気分 "great"、明日、366日前、月 "2026-13"）は断られ、
       DB に何も残らない
    3. 時間・気分・メモを全部空にして保存すると、その日の日記が消える
    4. ほかの人の日記は読めない（getMyStudyDiary にも、StudyDiary の get・list・索引の API にも出ない）。
       同じ日付で保存しても、ほかの人の日記は書き換わらない
    5. ゲストは2つの API を呼べない。StudyDiary を画面から直接作る・書き換える・消す API はない
    6. 問題を1問解く（submitSingle）と、その日の「解いた問題」が1増える。
       練習のセットを提出する（submitAttempt）と、セットの問題の数だけ増える

  ■ 利用者
    ほかのテストと混ざらないように、このテスト専用の名前（study-diary-a・study-diary-b）で作ります。
    テストの前後に、管理者の権限（adminDdb）でこの2人の日記を消します（前回の実行の残りで結果が変わらないように）。
*/

import fs from "node:fs";
import path from "node:path";

import { DeleteCommand, GetCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";
import { USER_ID_INDEX } from "../../shared/account-deletion";
import { addDays, jstDate } from "../../shared/date";
import { diaryId, type DiaryEntry, type StudyDiaryMonth } from "../../shared/study-diary";

import { adminDdb, ensureTestUser, sandboxTables, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();
const { ddb } = adminDdb();
const T = sandboxTables(["StudyDiary"] as const);

const QUESTION = "alg-0001"; // 解く問題（プールにある問題。正解かどうかは関係ない）
const PRACTICE_SET = "practice-01"; // 提出する練習のセット（6. で、模擬試験・練習の分も数えるかを確かめる）

let a: TestUser; // 日記を書く人
let b: TestUser; // 別の利用者（A の日記を読めないことの確認）

// ---------------------------------------------------------------
// 道具
// ---------------------------------------------------------------

/** 指定した利用者でログインする（前の利用者はログアウト） */
async function loginAs(user: TestUser) {
  await signOut().catch(() => undefined);
  const res = await signIn({ username: user.email, password: user.password });
  expect(res.isSignedIn).toBe(true);
}

/** API の結果から JSON を取り出す。エラーなら、Lambda のメッセージ付きの例外にする */
function unwrap<V>(res: { data?: unknown; errors?: { message: string }[] }): V {
  if (res.errors?.length) throw new Error(res.errors[0].message);
  return (typeof res.data === "string" ? JSON.parse(res.data) : res.data) as V;
}

/** saveStudyDiary に渡す値（時間・気分・メモは、空でもいつも全部送る） */
type SaveArgs = { date: string; minutes?: number | null; mood?: string | null; memo?: string | null };

/**
 * ログイン中の利用者で、日記を保存する。
 *
 * @returns 保存したあとの日記。消したときは null
 */
async function save(args: SaveArgs, authMode: "userPool" | "identityPool" = "userPool"): Promise<DiaryEntry | null> {
  const res = await client.mutations.saveStudyDiary(
    { date: args.date, minutes: args.minutes ?? null, mood: args.mood ?? null, memo: args.memo ?? null },
    { authMode },
  );
  return unwrap<DiaryEntry | null>(res);
}

/** ログイン中の利用者で、1か月分を読む */
async function fetchMonth(month: string, authMode: "userPool" | "identityPool" = "userPool"): Promise<StudyDiaryMonth> {
  const res = await client.queries.getMyStudyDiary({ month }, { authMode });
  return unwrap<StudyDiaryMonth>(res);
}

/** 管理者の権限で、日記を1件読む（強い整合性の読み込み＝直前の書き込みが必ず反映された値を読む） */
async function readDiary(sub: string, date: string) {
  const res = await ddb.send(
    new GetCommand({ TableName: T.StudyDiary, Key: { id: diaryId(sub, date) }, ConsistentRead: true }),
  );
  return res.Item as Record<string, unknown> | undefined;
}

/** 管理者の権限で、その利用者の日記をすべて消す（テストの前後の片付け） */
async function clearDiaries(sub: string) {
  const res = await ddb.send(
    new QueryCommand({
      TableName: T.StudyDiary,
      IndexName: USER_ID_INDEX.StudyDiary,
      KeyConditionExpression: "userId = :sub",
      ExpressionAttributeValues: { ":sub": sub },
      ProjectionExpression: "id",
    }),
  );
  for (const item of res.Items ?? []) {
    await ddb.send(new DeleteCommand({ TableName: T.StudyDiary, Key: { id: item.id } }));
  }
}

beforeAll(async () => {
  [a, b] = await Promise.all([ensureTestUser("study-diary-a"), ensureTestUser("study-diary-b")]);
  await Promise.all([clearDiaries(a.sub), clearDiaries(b.sub)]);
}, 60_000);

afterAll(async () => {
  await signOut().catch(() => undefined);
  await Promise.all([clearDiaries(a.sub), clearDiaries(b.sub)]).catch(() => undefined);
}, 60_000);

// ---------------------------------------------------------------
// 1. 保存と読み直し
// ---------------------------------------------------------------

describe("1. 本人が保存して読み直せる", () => {
  it("今日の日記を保存すると、getMyStudyDiary で読み直せる", async () => {
    const today = jstDate(new Date());
    await loginAs(a);
    const saved = await save({ date: today, minutes: 30, mood: "good", memo: "  トレースの練習  " });
    // メモの前後の空白は、サーバーで除かれる
    expect(saved).toMatchObject({ date: today, minutes: 30, mood: "good", memo: "トレースの練習" });

    const month = await fetchMonth(today.slice(0, 7));
    expect(month.entries.filter((e) => e.date === today)).toEqual([
      expect.objectContaining({ minutes: 30, mood: "good", memo: "トレースの練習" }),
    ]);
  });

  it("同じ日をもう一度保存しても1件のまま（丸ごと置き換わり、送らなかった項目は消える）", async () => {
    const today = jstDate(new Date());
    await loginAs(a);
    await save({ date: today, minutes: 45 }); // 気分・メモは空で送る
    const month = await fetchMonth(today.slice(0, 7));
    const todays = month.entries.filter((e) => e.date === today);
    expect(todays).toHaveLength(1);
    expect(todays[0]).toMatchObject({ minutes: 45, mood: null, memo: null });
    // DB の項目にも、前の気分・メモが残っていない（REMOVE で消えている）
    const item = await readDiary(a.sub, today);
    expect(item).toBeDefined();
    expect(item).not.toHaveProperty("mood");
    expect(item).not.toHaveProperty("memo");
  });

  it("過去の日（30日前）の日記も書き、書き直せる", async () => {
    const past = addDays(jstDate(new Date()), -30);
    await loginAs(a);
    await save({ date: past, mood: "hard" });
    await save({ date: past, mood: "normal", memo: "書き直した" });
    const month = await fetchMonth(past.slice(0, 7));
    expect(month.entries.filter((e) => e.date === past)).toEqual([
      expect.objectContaining({ mood: "normal", memo: "書き直した", minutes: null }),
    ]);
  });
});

// ---------------------------------------------------------------
// 2. 範囲の外の値
// ---------------------------------------------------------------

describe("2. 範囲の外の値は断られ、DB に何も残らない", () => {
  const today = () => jstDate(new Date());
  // 何も書いていない日（ここに書こうとして断られるはず）。1・3 のテストとぶつからないように 100日前にする
  const blank = () => addDays(today(), -100);

  const cases: [label: string, args: () => SaveArgs][] = [
    ["時間 1441分", () => ({ date: blank(), minutes: 1441 })],
    ["時間 -1分", () => ({ date: blank(), minutes: -1 })],
    ["1001文字のメモ", () => ({ date: blank(), memo: "あ".repeat(1001) })],
    ["気分 great", () => ({ date: blank(), mood: "great" })],
    ["明日の日付", () => ({ date: addDays(today(), 1), minutes: 10 })],
    ["366日前の日付", () => ({ date: addDays(today(), -366), minutes: 10 })],
  ];

  for (const [label, args] of cases) {
    it(`${label} は断られ、保存されない`, async () => {
      await loginAs(a);
      const input = args();
      await expect(save(input)).rejects.toThrow();
      expect(await readDiary(a.sub, input.date)).toBeUndefined();
    });
  }

  it("時間 1.5分（整数でない）は断られる（AppSync の Int の型で断られる）", async () => {
    await loginAs(a);
    await expect(save({ date: blank(), minutes: 1.5 })).rejects.toThrow();
    expect(await readDiary(a.sub, blank())).toBeUndefined();
  });

  it("月 2026-13 は読めない", async () => {
    await loginAs(a);
    await expect(fetchMonth("2026-13")).rejects.toThrow();
  });
});

// ---------------------------------------------------------------
// 3. 全部空にすると消える
// ---------------------------------------------------------------

describe("3. 全部空にして保存すると、その日の日記が消える", () => {
  it("時間・気分・メモをすべて空にすると null が返り、DB からも消える", async () => {
    const date = addDays(jstDate(new Date()), -2);
    await loginAs(a);
    await save({ date, minutes: 20 });
    expect(await readDiary(a.sub, date)).toBeDefined();
    expect(await save({ date, minutes: null, mood: null, memo: "   " })).toBeNull();
    expect(await readDiary(a.sub, date)).toBeUndefined();
  });
});

// ---------------------------------------------------------------
// 4. ほかの人の日記は読めない
// ---------------------------------------------------------------

describe("4. ほかの人の日記は読めない", () => {
  it("B の getMyStudyDiary に、A の日記は出ない", async () => {
    const today = jstDate(new Date());
    await loginAs(a);
    await save({ date: today, minutes: 15, memo: "A の日記" });
    await loginAs(b);
    const month = await fetchMonth(today.slice(0, 7));
    expect(month.entries).toEqual([]);
  });

  it("B は client.models.StudyDiary の get・list で A の日記を読めない", async () => {
    const today = jstDate(new Date());
    await loginAs(b);
    const got = await client.models.StudyDiary.get({ id: diaryId(a.sub, today) }, { authMode: "userPool" });
    expect(got.data ?? null).toBeNull();
    const listed = await client.models.StudyDiary.list({ authMode: "userPool" });
    expect((listed.data ?? []).filter((d) => d.userId === a.sub)).toEqual([]);
  });

  /*
    索引（GSI）を使う読み方は、get・list とは別の API（listStudyDiaryByUserIdAndDate）として作られます。
    この API は「userId を引数で受け取る」ので、B が A の sub を入れて呼べてしまいます。
    認可ルール（ownerDefinedIn("userId")）は、DynamoDB から読んだあとの結果を「ログインした本人の分だけ」に
    しぼるので、A の日記は返らないはずです。それを本物の AppSync で確かめます
    （get・list だけ確かめて、この入口を見落とすと、ここから他人の日記がもれるおそれがあるため）。
  */
  it("B が索引の API（listStudyDiaryByUserIdAndDate）に A の userId を入れても、A の日記は出ない", async () => {
    await loginAs(b);
    const res = await client.models.StudyDiary.listStudyDiaryByUserIdAndDate(
      { userId: a.sub },
      { authMode: "userPool" },
    );
    // 断られる（errors が返る）か、空の一覧が返るか、のどちらでもよい。A の日記が1件でも出たら失敗
    expect((res.data ?? []).filter((d) => d?.userId === a.sub)).toEqual([]);
  });

  /*
    saveStudyDiary は、書く相手をログイン情報（sub）だけで決めます（引数に userId はない）。
    そのため B が A と同じ日付で保存しても、B の日記ができるだけで、A の日記は変わらないはずです。
    管理者の権限で DB を直接読んで、A の日記が元のままであることを確かめます。
  */
  it("B が同じ日付で保存しても、A の日記は書き換わらない（B 自身の日記ができる）", async () => {
    const today = jstDate(new Date());
    await loginAs(b);
    await save({ date: today, minutes: 99, memo: "B の日記" });
    expect((await readDiary(a.sub, today))?.memo).toBe("A の日記");
    expect((await readDiary(b.sub, today))?.memo).toBe("B の日記");
    // あとのテストに B の日記が残らないように消す（3つとも空で保存すると消える）
    expect(await save({ date: today })).toBeNull();
  });

  it("A 本人は client.models.StudyDiary.get で自分の日記を読める", async () => {
    const today = jstDate(new Date());
    await loginAs(a);
    const got = await client.models.StudyDiary.get({ id: diaryId(a.sub, today) }, { authMode: "userPool" });
    expect(got.data?.memo).toBe("A の日記");
  });
});

// ---------------------------------------------------------------
// 5. ゲストと、直接書く API
// ---------------------------------------------------------------

describe("5. ゲストは呼べない。直接書く API はない", () => {
  it("ゲスト（identityPool）は getMyStudyDiary・saveStudyDiary を呼べない", async () => {
    await signOut().catch(() => undefined);
    const today = jstDate(new Date());
    await expect(fetchMonth(today.slice(0, 7), "identityPool")).rejects.toBeTruthy();
    await expect(save({ date: today, minutes: 10 }, "identityPool")).rejects.toBeTruthy();
  });

  it("client.models.StudyDiary に create・update・delete がない（書けるのは Lambda だけ）", async () => {
    /*
      data/resource.ts で disableOperations（作る・書き換える・消すの API を作らない設定）にしてあるので、
      型の上でも関数がありません。型を外して実行時にも無いことを確かめます
      （型の確かめだけだと、ビルドの設定によっては見のがすことがあるため）。
    */
    const model = client.models.StudyDiary as unknown as Record<string, unknown>;
    for (const op of ["create", "update", "delete"]) {
      if (typeof model[op] === "function") {
        // 万一関数があっても、呼んで失敗する（サーバーに mutation がない）ことを確かめる
        await loginAs(a);
        const res = (await (model[op] as (x: unknown) => Promise<{ data?: unknown; errors?: unknown[] }>)({
          id: diaryId(a.sub, "2026-01-01"),
          userId: a.sub,
          date: "2026-01-01",
        }).catch((e: unknown) => ({ errors: [e] }))) as { data?: unknown; errors?: unknown[] };
        expect(res.errors?.length ?? 0).toBeGreaterThan(0);
      } else {
        expect(model[op]).toBeUndefined();
      }
    }
  });
});

// ---------------------------------------------------------------
// 6. その日に解いた問題
// ---------------------------------------------------------------

describe("6. その日に解いた問題の数", () => {
  it("submitSingle を1回呼ぶと、今日の daily.answered が1増える", async () => {
    const today = jstDate(new Date());
    await loginAs(a);
    const before = (await fetchMonth(today.slice(0, 7))).daily.find((d) => d.date === today)?.answered ?? 0;

    const res = await client.mutations.submitSingle({ questionId: QUESTION, chosen: "ア" }, { authMode: "userPool" });
    if (res.errors?.length) throw new Error(res.errors[0].message);

    /*
      AnswerHistory の索引（GSI）は、書いた直後には反映されていないことがある（結果整合性）ので、
      数回まで読み直して待つ
    */
    let after = before;
    for (let i = 0; i < 10 && after === before; i++) {
      await new Promise((r) => setTimeout(r, 500));
      after = (await fetchMonth(today.slice(0, 7))).daily.find((d) => d.date === today)?.answered ?? 0;
    }
    expect(after).toBe(before + 1);
  });

  it("練習のセットを提出する（startSession → submitAttempt）と、今日の daily.answered がセットの問題の数だけ増える", async () => {
    /*
      submitAttempt は、セットの1問ごとに AnswerHistory を1件ずつ書きます（答えなかった問題も「解いた」に数える）。
      submitSingle とは別の Lambda なので、模擬試験・練習の分も数えられているかを、ここで別に確かめます。
    */
    const today = jstDate(new Date());
    const questionIds = practiceQuestionIds();
    await loginAs(a);
    const before = (await fetchMonth(today.slice(0, 7))).daily.find((d) => d.date === today)?.answered ?? 0;

    const started = unwrap<{ sessionId: string }>(
      await client.mutations.startSession({ setId: PRACTICE_SET, minutes: null }, { authMode: "userPool" }),
    );
    // 何も答えずに提出する（答えなかった問題も、AnswerHistory に1件ずつ残る）
    unwrap(
      await client.mutations.submitAttempt(
        { sessionId: started.sessionId, answers: JSON.stringify(questionIds.map(() => null)) },
        { authMode: "userPool" },
      ),
    );

    // 索引の反映を待つ（上の submitSingle のテストと同じ理由）
    let after = before;
    for (let i = 0; i < 10 && after !== before + questionIds.length; i++) {
      await new Promise((r) => setTimeout(r, 500));
      after = (await fetchMonth(today.slice(0, 7))).daily.find((d) => d.date === today)?.answered ?? 0;
    }
    expect(after).toBe(before + questionIds.length);
  });
});

/** 練習 第1回の問題IDの一覧を、手元のセットのファイル（content/sets/sets.json）から読む（mypage.test.ts と同じ） */
function practiceQuestionIds(): string[] {
  const file = JSON.parse(fs.readFileSync(path.join("content", "sets", "sets.json"), "utf8"));
  return file.sets.find((s: { id: string }) => s.id === PRACTICE_SET).questionIds;
}
