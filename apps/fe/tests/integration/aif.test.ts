/*
  ================================================================
  AWS AI プラクティショナーの API の結合テスト（sandbox の本物のバックエンドに対して行う。MX-7 後半）── npm run test:authz
  ================================================================
  apps/fe/amplify にある AWS AI 用の Lambda（startAifSession・saveAifSession・submitAifAttempt・getAifMyStats）について、
  docs/spec/10-multi-exam.md 9-7 の決まりと、CLAUDE.md の「絶対に守るルール」1・2 を確かめます。

    1. ゲスト（ログインしていない人）は、どの API も使えない（ゲストは apps/aif のサーバーアクションで解く）
    2. 始めたときに返るのは問題文だけで、正解・解説は入っていない
    3. 提出すると、サーバーで採点し、受験の記録（AifAttempt）と問題ごとの記録（AifAnswerHistory）が残る。
       基本情報の記録（Attempt）には入らない
    4. 他人のセッションには、途中保存も提出もできない。マイページには本人の記録だけが出る
    5. 締め切り（deadline＋猶予）を過ぎて送られた解答は使わず、途中保存の解答で採点する。2回目の提出は拒否する
    6. 存在しない回は始められない
    7. 続きから再開（getAifResume）：本人の、締め切り前の解答中のセッションだけが、途中の解答つきで返る（2026-11-29）
    8. 過去の受験の見直し（getAifReview）：本人の受験だけ。他人の受験は断る（2026-11-29）
    9. 1問ずつのモード（getAifSingle・submitAifSingle）：問題文だけが返り、採点すると記録が残る。まだ解いていない問題から出る（2026-11-29）
   10. マイページの「1問ずつの記録」（getAifMyStats の single。2026-11-30）：1問ずつの解答だけを数える。
       間違えると一覧に入り、正解すると消える。本人の分だけ。正解・解説は入らない
*/

import fs from "node:fs";
import path from "node:path";

import { GetCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";

import { adminDdb, ensureTestUser, sandboxTables, type TestUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();
const T = sandboxTables(["AifSession", "AifAttempt", "AifAnswerHistory", "Attempt"] as const);

const PRACTICE = "aif-p1-01"; // 分野1の練習 第1回（10問・時間なし）
const MOCK = "aif-mock-02"; //   模擬試験 第2回（65問・90分。ゲストは解けない回）

/** API の結果からデータを取り出す。エラーなら例外にする（Lambda のメッセージ付き） */
function unwrap(res: { data?: unknown; errors?: readonly { message: string }[] }): Record<string, unknown> {
  if (res.errors?.length) throw new Error(res.errors[0].message);
  return (typeof res.data === "string" ? JSON.parse(res.data) : res.data) as Record<string, unknown>;
}

/** 指定した利用者でログインする（前の利用者はログアウト） */
async function loginAs(user: TestUser) {
  await signOut();
  const res = await signIn({ username: user.email, password: user.password });
  expect(res.isSignedIn).toBe(true);
}

type Q = { id: string; choices: string[]; answerCount: number };
/** どの問題にも、先頭から決められた数だけ選んだ解答を作る（"A" や "A","B"） */
const firstChoices = (qs: Q[]) =>
  Object.fromEntries(qs.map((q) => [q.id, ["A", "B", "C", "D", "E"].slice(0, q.answerCount)]));

let member: TestUser;
let other: TestUser;

beforeAll(async () => {
  [member, other] = await Promise.all([ensureTestUser("a"), ensureTestUser("b")]);
}, 60_000);

describe("ゲスト", () => {
  it("AWS AI の API はどれも使えない（認可ルールで断られる）", async () => {
    await signOut();
    const calls = [
      () => client.mutations.startAifSession({ setId: PRACTICE }, { authMode: "identityPool" }),
      () => client.queries.getAifMyStats({ authMode: "identityPool" }),
      () => client.queries.getAifResume({ setId: PRACTICE }, { authMode: "identityPool" }),
      () => client.queries.getAifSingle({ domain: 1 }, { authMode: "identityPool" }),
      () => client.mutations.submitAifSingle({ questionId: "aif-0001", answer: '["A"]' }, { authMode: "identityPool" }),
    ];
    for (const call of calls) {
      const res = await call();
      expect(res.errors?.length ?? 0).toBeGreaterThan(0);
      expect(res.data ?? null).toBeNull();
    }
  });
});

describe("ログインした人", () => {
  it("始めると問題文だけが返り、提出するとサーバーで採点して、AWS AI の表にだけ記録が残る", async () => {
    await loginAs(member);
    const started = unwrap(await client.mutations.startAifSession({ setId: PRACTICE }));
    const sessionId = started.sessionId as string;
    const questions = started.questions as Q[];
    expect(questions).toHaveLength(10);
    expect(started.deadline).toBeNull(); // 練習は時間なし
    // 正解・解説が入っていない
    const text = JSON.stringify(started);
    expect(text).not.toContain('"answer"');
    expect(text).not.toContain('"explanation"');

    const answers = firstChoices(questions);
    unwrap(await client.mutations.saveAifSession({ sessionId, answers: JSON.stringify(answers) }));
    const res = unwrap(await client.mutations.submitAifAttempt({ sessionId, answers: JSON.stringify(answers) }));
    expect(res.total).toBe(10);
    expect(res.late).toBe(false);
    const items = res.items as { id: string; selected: string[]; answer: string[]; explanation: string; correct: boolean }[];
    expect(items).toHaveLength(10);
    expect(items.every((i) => i.explanation.length > 0 && i.answer.length > 0)).toBe(true);
    expect(res.correct).toBe(items.filter((i) => i.correct).length);

    const { ddb } = adminDdb();
    const attemptId = res.attemptId as string;
    const attempt = (await ddb.send(new GetCommand({ TableName: T.AifAttempt, Key: { id: attemptId } }))).Item;
    expect(attempt).toMatchObject({ userId: member.sub, setId: PRACTICE, mode: "practice", total: 10 });
    const history = await ddb.send(
      new QueryCommand({
        TableName: T.AifAnswerHistory,
        IndexName: "aifAnswerHistoriesByAttemptId",
        KeyConditionExpression: "attemptId = :a",
        ExpressionAttributeValues: { ":a": attemptId },
      }),
    );
    expect(history.Items).toHaveLength(10);
    // 基本情報の受験の表には入らない
    const feAttempt = (await ddb.send(new GetCommand({ TableName: T.Attempt, Key: { id: attemptId } }))).Item;
    expect(feAttempt).toBeUndefined();

    // マイページに、この受験が出る
    const stats = unwrap(await client.queries.getAifMyStats());
    expect((stats.history as { id: string }[]).some((h) => h.id === attemptId)).toBe(true);
    expect((stats.streak as { current: number }).current).toBeGreaterThanOrEqual(1);
  });

  it("ゲストが解けない回（模擬試験 第2回）も始められ、時間は90分", async () => {
    await loginAs(member);
    const started = unwrap(await client.mutations.startAifSession({ setId: MOCK }));
    expect(started.questions as Q[]).toHaveLength(65);
    expect(started.minutes).toBe(90);
    const ms = Date.parse(started.deadline as string) - Date.parse(started.startedAt as string);
    expect(ms).toBe(90 * 60_000);
  });

  it("存在しない回は始められない", async () => {
    await loginAs(member);
    await expect(client.mutations.startAifSession({ setId: "mock-01" }).then(unwrap)).rejects.toThrow(/回が見つかりません/);
  });
});

describe("他人のデータ", () => {
  it("他人のセッションには途中保存も提出もできず、マイページには本人の記録だけが出る", async () => {
    await loginAs(member);
    const started = unwrap(await client.mutations.startAifSession({ setId: PRACTICE }));
    const sessionId = started.sessionId as string;

    await loginAs(other);
    await expect(
      client.mutations.saveAifSession({ sessionId, answers: JSON.stringify({}) }).then(unwrap),
    ).rejects.toThrow(/見つかりません/);
    await expect(client.mutations.submitAifAttempt({ sessionId }).then(unwrap)).rejects.toThrow(/見つかりません/);

    // B のマイページに、A の受験は出ない（B の記録は、B の分だけ）
    const stats = unwrap(await client.queries.getAifMyStats());
    const { ddb } = adminDdb();
    for (const h of stats.history as { id: string }[]) {
      const item = (await ddb.send(new GetCommand({ TableName: T.AifAttempt, Key: { id: h.id } }))).Item;
      expect(item?.userId).toBe(other.sub);
    }
  });
});

describe("締め切りと2回目の提出", () => {
  it("締め切りを過ぎて届いた解答は使わず、途中保存の解答で採点する。2回目の提出は拒否する", async () => {
    await loginAs(member);
    const started = unwrap(await client.mutations.startAifSession({ setId: MOCK }));
    const sessionId = started.sessionId as string;
    const questions = started.questions as Q[];

    // 締め切りの前に「先頭から」の解答で途中保存しておく
    const saved = firstChoices(questions);
    unwrap(await client.mutations.saveAifSession({ sessionId, answers: JSON.stringify(saved) }));

    // 終了時刻を1分前に書き換える（猶予30秒も過ぎた状態を作る）
    const { ddb } = adminDdb();
    await ddb.send(
      new UpdateCommand({
        TableName: T.AifSession,
        Key: { id: sessionId },
        UpdateExpression: "SET deadline = :d",
        ExpressionAttributeValues: { ":d": new Date(Date.now() - 60_000).toISOString() },
      }),
    );

    // 締め切りを過ぎたセッションは、続きから再開できない（時間を延ばせないように）
    const resume = unwrap(await client.queries.getAifResume({ setId: MOCK })) as { sessionId?: string } | null;
    expect(resume?.sessionId).not.toBe(sessionId);

    // 締め切りのあとの途中保存は断られる
    await expect(
      client.mutations.saveAifSession({ sessionId, answers: JSON.stringify({}) }).then(unwrap),
    ).rejects.toThrow(/保存できません/);

    // 締め切りのあとに「何も選ばない」で提出しても、途中保存の解答で採点される
    const res = unwrap(await client.mutations.submitAifAttempt({ sessionId, answers: JSON.stringify({}) }));
    expect(res.late).toBe(true);
    const items = res.items as { id: string; selected: string[] }[];
    expect(items.every((i) => JSON.stringify(i.selected) === JSON.stringify(saved[i.id]))).toBe(true);

    // 2回目の提出は拒否される
    await expect(client.mutations.submitAifAttempt({ sessionId }).then(unwrap)).rejects.toThrow(/提出済み/);
  });
});

describe("続きから再開", () => {
  it("途中保存した本人のセッションが、途中の解答つきで返る。提出したあとは返らない。他人には返らない", async () => {
    await loginAs(member);
    const started = unwrap(await client.mutations.startAifSession({ setId: PRACTICE }));
    const sessionId = started.sessionId as string;
    const questions = started.questions as Q[];
    const partial = { [questions[0].id]: firstChoices(questions)[questions[0].id] };
    unwrap(await client.mutations.saveAifSession({ sessionId, answers: JSON.stringify(partial) }));

    const resume = unwrap(await client.queries.getAifResume({ setId: PRACTICE }));
    expect(resume.sessionId).toBe(sessionId); // いちばん新しいセッション
    expect(resume.answers).toEqual(partial);
    expect(resume.questions as Q[]).toHaveLength(10);
    expect(JSON.stringify(resume)).not.toContain('"explanation"');

    // 他人には、この人のセッションは返らない
    await loginAs(other);
    const forOther = unwrap(await client.queries.getAifResume({ setId: PRACTICE })) as { sessionId?: string } | null;
    expect(forOther?.sessionId).not.toBe(sessionId);

    // 提出したあとは、このセッションは返らない
    await loginAs(member);
    unwrap(await client.mutations.submitAifAttempt({ sessionId }));
    const after = unwrap(await client.queries.getAifResume({ setId: PRACTICE })) as { sessionId?: string } | null;
    expect(after?.sessionId).not.toBe(sessionId);
  });
});

describe("過去の受験の見直し", () => {
  it("本人の受験は解答・正解・解説つきで見直せる。他人の受験は断る", async () => {
    await loginAs(member);
    const started = unwrap(await client.mutations.startAifSession({ setId: PRACTICE }));
    const questions = started.questions as Q[];
    const answers = firstChoices(questions);
    const submitted = unwrap(
      await client.mutations.submitAifAttempt({ sessionId: started.sessionId as string, answers: JSON.stringify(answers) }),
    );
    const attemptId = submitted.attemptId as string;

    const review = unwrap(await client.queries.getAifReview({ attemptId }));
    expect(review.setId).toBe(PRACTICE);
    const items = review.items as { id: string; selected: string[]; explanation: string }[];
    expect(items).toHaveLength(10);
    expect(items.every((i) => JSON.stringify(i.selected) === JSON.stringify(answers[i.id]) && i.explanation.length > 0)).toBe(true);
    expect(review.correct).toBe(submitted.correct);

    await loginAs(other);
    await expect(client.queries.getAifReview({ attemptId }).then(unwrap)).rejects.toThrow(/見つかりません/);
  });
});

describe("1問ずつのモード", () => {
  it("分野で絞った問題文だけが返り、採点すると記録が残って、その問題は「まだ解いていない」から外れる", async () => {
    await loginAs(other); // 記録の少ない利用者 B で確かめる
    const before = unwrap(await client.queries.getAifSingle({ domain: 4 }));
    const qs = before.questions as (Q & { domain: number })[];
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.length).toBeLessThanOrEqual(10);
    expect(qs.every((q) => q.domain === 4)).toBe(true);
    expect(JSON.stringify(before)).not.toContain('"explanation"');

    const q = qs[0];
    // 決められた数を選んでいない解答は断る
    await expect(
      client.mutations.submitAifSingle({ questionId: q.id, answer: "[]" }).then(unwrap),
    ).rejects.toThrow(/選んでください/);

    const counts = before.counts as { unanswered: number };
    const graded = unwrap(
      await client.mutations.submitAifSingle({ questionId: q.id, answer: JSON.stringify(firstChoices([q])[q.id]) }),
    );
    expect(graded.id).toBe(q.id);
    expect((graded.explanation as string).length).toBeGreaterThan(0);

    const after = unwrap(await client.queries.getAifSingle({ domain: 4 }));
    if (counts.unanswered > 0) {
      expect((after.counts as { unanswered: number }).unanswered).toBe(counts.unanswered - 1);
      expect((after.questions as Q[])[0].id).not.toBe(q.id);
    }

    // 分野の指定が正しくなければ断る
    await expect(client.queries.getAifSingle({ domain: 9 }).then(unwrap)).rejects.toThrow(/分野/);
  });

  /*
    分野の一覧（domains。2026-12-01 UI の見直しで、分野をチェックでいくつでも選べるようにした）。
    一覧の中身は、サーバー（parseDomainList）が1つずつ確かめる（CLAUDE.md の「絶対に守るルール」2）
  */
  it("分野の一覧で絞れ、分野ごとの問題の数（domainCounts）も返る。知らない番号・空の一覧は断る（2026-12-01）", async () => {
    await loginAs(other);
    const res = unwrap(await client.queries.getAifSingle({ domains: [2, 4] }));
    const qs = res.questions as (Q & { domain: number })[];
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.every((q) => q.domain === 2 || q.domain === 4)).toBe(true);
    const domainCounts = res.domainCounts as Record<string, number>;
    expect((res.counts as { total: number }).total).toBe(domainCounts["2"] + domainCounts["4"]);
    expect(JSON.stringify(res)).not.toContain('"explanation"');

    // 古い画面のための1つの番号（domain）も、今までどおり使える
    const one = unwrap(await client.queries.getAifSingle({ domain: 3 }));
    expect((one.counts as { total: number }).total).toBe(domainCounts["3"]);

    await expect(client.queries.getAifSingle({ domains: [1, 9] }).then(unwrap)).rejects.toThrow(/分野/);
    await expect(client.queries.getAifSingle({ domains: [] }).then(unwrap)).rejects.toThrow(/分野/);
    await expect(client.queries.getAifSingle({ domains: [1, 1, 1, 1, 1, 1] }).then(unwrap)).rejects.toThrow(/分野/);
  });
});

describe("マイページの1問ずつの記録（2026-11-30）", () => {
  /*
    正解は、テストの側だけが Lambda に同梱したファイル（aif-pool.json）から読む（わざと間違える・正解するため）。
    画面や API からは、採点の前に正解が届くことはない
  */
  const pool = JSON.parse(
    fs.readFileSync(path.join("amplify", "functions", "_lib", "aif-pool.json"), "utf8"),
  ) as { questions: Record<string, { answer: string[]; answerCount: number; choices: string[] }> };
  const QID = "aif-0007";
  const right = pool.questions[QID].answer;
  // 正解と1つも重ならない選び方（間違いになる）
  const wrongChoice = ["A", "B", "C", "D", "E"]
    .slice(0, pool.questions[QID].choices.length)
    .filter((l) => !right.includes(l))
    .slice(0, pool.questions[QID].answerCount);
  type Single = { answered: number; correct: number; rate: number | null; solvedCount: number; poolTotal: number; wrong: { questionId: string }[] };
  const single = async () => (unwrap(await client.queries.getAifMyStats()).single as Single);

  it("1問ずつで間違えると一覧に入り、正解すると消える。正解・解説は入らない。本人の分だけ", async () => {
    await loginAs(other);
    const otherBefore = await single();

    await loginAs(member);
    const before = await single();
    expect(before.poolTotal).toBeGreaterThan(0);

    const g1 = unwrap(await client.mutations.submitAifSingle({ questionId: QID, answer: JSON.stringify(wrongChoice) }));
    expect(g1.correct).toBe(false);
    const wrongOnce = await single();
    expect(wrongOnce.answered).toBe(before.answered + 1);
    expect(wrongOnce.correct).toBe(before.correct);
    expect(wrongOnce.wrong[0].questionId).toBe(QID);

    const g2 = unwrap(await client.mutations.submitAifSingle({ questionId: QID, answer: JSON.stringify(right) }));
    expect(g2.correct).toBe(true);
    const fixed = await single();
    expect(fixed.answered).toBe(wrongOnce.answered + 1);
    expect(fixed.correct).toBe(wrongOnce.correct + 1);
    expect(fixed.wrong.map((w) => w.questionId)).not.toContain(QID);
    // 正解・解説は入らない（正誤の記録だけで集計している）
    expect(JSON.stringify(fixed)).not.toMatch(/"explanation"|"answer"|"choiceNotes"/);

    // 受験（練習）で解いても、1問ずつの記録の数は変わらない
    const started = unwrap(await client.mutations.startAifSession({ setId: PRACTICE }));
    unwrap(await client.mutations.submitAifAttempt({ sessionId: started.sessionId as string, answers: "{}" }));
    expect((await single()).answered).toBe(fixed.answered);

    // 他人（利用者 B）の記録は変わらない（本人の分だけを読む）
    await loginAs(other);
    expect((await single()).answered).toBe(otherBefore.answered);
  });

  it("ゲストは getAifMyStats を呼べない", async () => {
    await signOut();
    const res = await client.queries.getAifMyStats({ authMode: "identityPool" });
    expect(res.errors?.length ?? 0).toBeGreaterThan(0);
    expect(res.data ?? null).toBeNull();
  });
});
