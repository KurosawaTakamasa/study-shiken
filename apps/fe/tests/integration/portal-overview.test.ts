/*
  ================================================================
  入口のマイページの API（getPortalOverview）の結合テスト（sandbox の本物のバックエンドに対して行う。2026-11-29）── npm run test:authz
  ================================================================
  docs/spec/10-multi-exam.md 9-11 の決まりと、CLAUDE.md の「絶対に守るルール」2 を確かめます。

    1. ゲスト（ログインしていない人）は使えない（認可ルールで断られる）
    2. 何も解いていない利用者は、exams が空で、連続学習日数も null（ほかの利用者の記録は混ざらない）
    3. 基本情報だけ解いた利用者は、基本情報の1枚だけ。連続学習日数が付く
    4. AWS AI だけ解いた利用者は、AWS AI の1枚だけ。AWS AI の解答でも連続学習日数が更新されている（9-7・9-8）
    5. 両方解いた利用者は、基本情報 → AWS AI の2枚。連続学習日数は試験をまたいで1つ（同じ日に両方解いても1日）
    6. 「次にやること」のリンクは、sandbox では手元の開発サーバーの絶対 URL（amplify/backend.ts の FE_ORIGIN・AIF_ORIGIN）

  「何も解いていない」状態から始めるため、毎回新しい使い捨ての利用者を作り（createDisposableUser）、
  最後に退会（deleteAccount）させて、記録ごと消します（共有の利用者 "a"・"b" はほかのテストで記録が増えるため使わない）。
*/

import { Amplify } from "aws-amplify";
import { signIn, signOut } from "aws-amplify/auth";
import { generateClient } from "aws-amplify/data";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";
import type { PortalExamOverview, PortalOverview } from "../../shared/portal-overview";

import { createDisposableUser, deleteDisposableUser, type DisposableUser } from "./test-users";

Amplify.configure(outputs);
const client = generateClient<Schema>();

const FE_QUESTION = "alg-0001"; // 基本情報の1問ずつで解く問題（正解かどうかは関係ない）
const AIF_PRACTICE = "aif-p1-01"; // AWS AI の分野1の練習 第1回（10問・時間なし）

/** API の結果からデータを取り出す。エラーなら例外にする（Lambda のメッセージ付き） */
function unwrap(res: { data?: unknown; errors?: readonly { message: string }[] }): Record<string, unknown> {
  if (res.errors?.length) throw new Error(res.errors[0].message);
  return (typeof res.data === "string" ? JSON.parse(res.data) : res.data) as Record<string, unknown>;
}

/** 指定した利用者でログインする（前の利用者はログアウト） */
async function loginAs(user: DisposableUser) {
  await signOut().catch(() => undefined);
  const res = await signIn({ username: user.email, password: user.password });
  expect(res.isSignedIn).toBe(true);
}

/** ログイン中の利用者で、入口のマイページの中身を読む */
async function overview(): Promise<PortalOverview> {
  return unwrap(await client.queries.getPortalOverview()) as unknown as PortalOverview;
}

/** ログイン中の利用者で、基本情報の1問ずつを1問解く */
async function solveFe() {
  unwrap(await client.mutations.submitSingle({ questionId: FE_QUESTION, chosen: "ア" }));
}

/** ログイン中の利用者で、AWS AI の練習を1回解いて提出する（どの問題も先頭から決められた数を選ぶ） */
async function solveAif() {
  const started = unwrap(await client.mutations.startAifSession({ setId: AIF_PRACTICE }));
  const qs = started.questions as { id: string; answerCount: number }[];
  const answers = Object.fromEntries(qs.map((q) => [q.id, ["A", "B", "C", "D", "E"].slice(0, q.answerCount)]));
  unwrap(
    await client.mutations.submitAifAttempt({ sessionId: started.sessionId as string, answers: JSON.stringify(answers) }),
  );
}

/** 試験の1枚分を探す */
const card = (o: PortalOverview, exam: "fe" | "aif") => o.exams.find((e) => e.exam === exam) as PortalExamOverview;

/*
  使い捨ての利用者。後片付けでは、まず本人として退会させ（記録を全部消す）、
  それに失敗しても Cognito の利用者だけは消す（deleteDisposableUser）
*/
const users: DisposableUser[] = [];
let none: DisposableUser; //  何も解いていない
let feOnly: DisposableUser; // 基本情報だけ
let aifOnly: DisposableUser; // AWS AI だけ
let both: DisposableUser; //   両方

beforeAll(async () => {
  [none, feOnly, aifOnly, both] = await Promise.all(
    ["portal-none", "portal-fe", "portal-aif", "portal-both"].map((label) => createDisposableUser(label)),
  );
  users.push(none, feOnly, aifOnly, both);
}, 60_000);

afterAll(async () => {
  for (const u of users) {
    try {
      await loginAs(u);
      await client.graphql({ query: "mutation DeleteAccount { deleteAccount }" });
    } catch {
      // 退会できなくても、下で Cognito の利用者は消す
    }
    await deleteDisposableUser(u).catch(() => undefined);
  }
  await signOut().catch(() => undefined);
}, 180_000);

describe("ゲスト", () => {
  it("getPortalOverview は使えない（認可ルールで断られる）", async () => {
    await signOut();
    const res = await client.queries.getPortalOverview({ authMode: "identityPool" });
    expect(res.errors?.length ?? 0).toBeGreaterThan(0);
    expect(res.data ?? null).toBeNull();
  });
});

describe("ログインした人（本人の分だけ）", () => {
  it("何も解いていなければ、exams は空で、連続学習日数は null", async () => {
    await loginAs(none);
    expect(await overview()).toEqual({ streak: null, exams: [] });
  });

  it("基本情報だけ解いた人は、基本情報の1枚だけ。リンクは sandbox の基本情報（localhost:3000）", async () => {
    await loginAs(feOnly);
    await solveFe();
    const o = await overview();
    expect(o.exams.map((e) => e.exam)).toEqual(["fe"]);
    const fe = card(o, "fe");
    expect(fe).toMatchObject({ answeredCount: 1, attemptCount: 0, recentRate: null, pass: null });
    expect(fe.lastStudiedAt).not.toBeNull();
    expect(fe.next.length).toBeGreaterThan(0);
    expect(fe.next.length).toBeLessThanOrEqual(3);
    expect(fe.next.every((n) => n.href.startsWith("http://localhost:3000/"))).toBe(true);
    // 模擬試験をまだ受けていないので、第1回を勧める
    expect(fe.next.map((n) => n.href)).toContain("http://localhost:3000/sets/mock-01");
    expect(o.streak).toEqual({ current: 1, longest: 1, studiedToday: true });
  });

  it("AWS AI だけ解いた人は、AWS AI の1枚だけ。AWS AI の解答でも連続学習日数が付く", async () => {
    await loginAs(aifOnly);
    await solveAif();
    const o = await overview();
    expect(o.exams.map((e) => e.exam)).toEqual(["aif"]);
    const aif = card(o, "aif");
    expect(aif).toMatchObject({ answeredCount: 10, attemptCount: 1, pass: null }); // 練習なので合格の目安はない
    expect(typeof aif.recentRate).toBe("number");
    expect(aif.weak?.label).toBe("AI と ML の基礎"); // 解いたのは分野1だけ
    expect(aif.next.every((n) => n.href.startsWith("http://localhost:3001/"))).toBe(true);
    expect(aif.next.map((n) => n.href)).toContain("http://localhost:3001/sets/aif-mock-01");
    expect(o.streak).toEqual({ current: 1, longest: 1, studiedToday: true });
  });

  it("両方解いた人は、基本情報 → AWS AI の2枚。連続学習日数は試験をまたいで1つ（同じ日なら1日）", async () => {
    await loginAs(both);
    await solveFe();
    await solveAif();
    const o = await overview();
    expect(o.exams.map((e) => e.exam)).toEqual(["fe", "aif"]);
    expect(card(o, "fe").answeredCount).toBe(1);
    expect(card(o, "aif").answeredCount).toBe(10);
    expect(o.streak).toEqual({ current: 1, longest: 1, studiedToday: true });
    // 正解・解説の中身は返さない
    const text = JSON.stringify(o);
    expect(text).not.toContain('"answer"');
    expect(text).not.toContain('"explanation"');
  });
});
