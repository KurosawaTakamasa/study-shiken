/*
  ================================================================
  学習日記（getMyStudyDiary・saveStudyDiary）の結合テスト（CF-4）
  ================================================================
  今の apps/fe/tests/integration/study-diary.test.ts（AWS の sandbox に対して流していたもの）の確かめを、
  手元の D1 に対して流します。入力の検査の細かい場合分けは apps/fe/shared/study-diary.test.ts（単体テスト）で
  確かめているので、ここでは「サーバーでも本当に断られるか」「本人の分しか読み書きできないか」を中心に確かめます。

    1. 本人が保存して読み直せる。同じ日をもう一度保存しても1件のまま（上書き）。過去の日も書き直せる
    2. 範囲の外の値（時間 1441・-1・1.5、1001文字のメモ、気分 "great"、明日、366日前、月 "2026-13"）は 400 で断られ、
       表に何も残らない
    3. 時間・気分・メモを全部空にして保存すると、その日の日記が消える
    4. ほかの人の日記は読めない。同じ日付で保存しても、ほかの人の日記は書き換わらない。本文の userId・id は使われない
    5. ゲストは2つの操作を呼べない（401）
    6. その日に解いた問題の数は 全部の試験の解答の記録（AnswerHistory・AifAnswerHistory・CertAnswerHistory。2026-12-14 から）から数える（本人の分だけ・その月の日本の日付で）

  今のテストにあった「StudyDiary を画面から直接読み書きする API（client.models.StudyDiary）がない・読めない」の確かめは、
  新しい API では表を直接読み書きする入口そのものがない（操作は POST /v1/<操作> だけ）ので、
  「名前の似た操作（createStudyDiary など）が 404」で確かめます。
  submitSingle・submitAttempt で記録を作る確かめは、ほかの組の操作に頼らないように、AnswerHistory に直接行を入れて確かめます。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { addDays, jstDate } from "../../fe/shared/date";
import { diaryId, jstDayStartIso, type DiaryEntry, type StudyDiaryMonth } from "../../fe/shared/study-diary";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

const A = "diary-a"; // 日記を書く人
const B = "diary-b"; // 別の利用者（A の日記を読めないことの確認）

/** 今日（日本の日付） */
const today = () => jstDate(new Date());

/** saveStudyDiary に渡す値（時間・気分・メモは、空でもいつも全部送る） */
type SaveArgs = { date: string; minutes?: unknown; mood?: unknown; memo?: unknown; [k: string]: unknown };

/** 日記を保存する。時間・気分・メモを送らなかったときは null として送る（今の画面と同じ送り方） */
function save(args: SaveArgs, as: string = A) {
  return api.call<DiaryEntry | null | { error: string }>(
    "saveStudyDiary",
    { minutes: null, mood: null, memo: null, ...args },
    as,
  );
}

/** 1か月分を読む */
function fetchMonth(month: string, as: string = A) {
  return api.call<StudyDiaryMonth>("getMyStudyDiary", { month }, as);
}

/** 表を直接読んで、日記を1行返す（なければ null） */
function readDiary(userId: string, date: string) {
  return api.db
    .prepare("SELECT * FROM StudyDiary WHERE id = ?")
    .bind(diaryId(userId, date))
    .first<Record<string, unknown>>();
}

let historySeq = 0;
/** AnswerHistory に解答の記録を1行入れる（submitSingle・submitAttempt が書く行の代わり） */
async function addAnswer(userId: string, answeredAt: string, correct: boolean) {
  historySeq += 1;
  await api.db
    .prepare(
      `INSERT INTO AnswerHistory (id, userId, questionId, attemptId, mode, chosen, correct, timeSec, answeredAt, createdAt, updatedAt)
       VALUES (?, ?, 'alg-0001', NULL, 'single', 'ア', ?, NULL, ?, ?, ?)`,
    )
    .bind(`h-${historySeq}`, userId, correct ? 1 : 0, answeredAt, answeredAt, answeredAt)
    .run();
}

// ---------------------------------------------------------------
// 1. 保存と読み直し
// ---------------------------------------------------------------

describe("1. 本人が保存して読み直せる", () => {
  it("今日の日記を保存すると、getMyStudyDiary で読み直せる（メモの前後の空白は除かれる）", async () => {
    const r = await save({ date: today(), minutes: 30, mood: "good", memo: "  トレースの練習  " });
    expect(r.status).toBe(200);
    expect(r.json).toMatchObject({ date: today(), minutes: 30, mood: "good", memo: "トレースの練習" });
    expect(typeof (r.json as DiaryEntry).updatedAt).toBe("string");

    const month = await fetchMonth(today().slice(0, 7));
    expect(month.status).toBe(200);
    expect(month.json.month).toBe(today().slice(0, 7));
    expect(month.json.entries.filter((e) => e.date === today())).toEqual([
      expect.objectContaining({ minutes: 30, mood: "good", memo: "トレースの練習" }),
    ]);
  });

  it("返す日記の項目は date・minutes・mood・memo・updatedAt だけ（userId などは返さない）", async () => {
    const month = await fetchMonth(today().slice(0, 7));
    const entry = month.json.entries.find((e) => e.date === today());
    expect(Object.keys(entry ?? {}).sort()).toEqual(["date", "memo", "minutes", "mood", "updatedAt"]);
  });

  it("同じ日をもう一度保存しても1件のまま（丸ごと置き換わり、送らなかった項目は消える。createdAt は変わらない）", async () => {
    const before = await readDiary(A, today());
    await save({ date: today(), minutes: 45 }); // 気分・メモは空で送る
    const month = await fetchMonth(today().slice(0, 7));
    const todays = month.json.entries.filter((e) => e.date === today());
    expect(todays).toHaveLength(1);
    expect(todays[0]).toMatchObject({ minutes: 45, mood: null, memo: null });

    // 表の行にも、前の気分・メモが残っていない
    const row = await readDiary(A, today());
    expect(row).toMatchObject({ id: diaryId(A, today()), userId: A, date: today(), minutes: 45, mood: null, memo: null });
    expect(row?.createdAt).toBe(before?.createdAt);
    const count = await api.db
      .prepare("SELECT COUNT(*) AS n FROM StudyDiary WHERE userId = ? AND date = ?")
      .bind(A, today())
      .first<{ n: number }>();
    expect(count?.n).toBe(1);
  });

  it("時間・気分・メモの引数を送らなかったときも、空として置き換わる", async () => {
    const date = addDays(today(), -5);
    await save({ date, minutes: 10, mood: "hard", memo: "前のメモ" });
    const r = await api.call<DiaryEntry>("saveStudyDiary", { date, minutes: 20 }, A);
    expect(r.json).toMatchObject({ date, minutes: 20, mood: null, memo: null });
  });

  it("時間 0分 は空ではなく「0分」として保存される", async () => {
    const date = addDays(today(), -6);
    const r = await save({ date, minutes: 0 });
    expect(r.json).toMatchObject({ date, minutes: 0 });
    expect(await readDiary(A, date)).not.toBeNull();
  });

  it("時間を数字だけの文字 \"30\" で送っても、数の 30 として保存される（表にも数で入る）", async () => {
    const date = addDays(today(), -8);
    const r = await save({ date, minutes: "30" });
    expect(r.json).toMatchObject({ date, minutes: 30 });
    expect((await readDiary(A, date))?.minutes).toBe(30);
  });

  it("過去の日（30日前）の日記も書き、書き直せる", async () => {
    const past = addDays(today(), -30);
    await save({ date: past, mood: "hard" });
    await save({ date: past, mood: "normal", memo: "書き直した" });
    const month = await fetchMonth(past.slice(0, 7));
    expect(month.json.entries.filter((e) => e.date === past)).toEqual([
      expect.objectContaining({ mood: "normal", memo: "書き直した", minutes: null }),
    ]);
  });

  it("365日前の日も書ける（範囲のいちばん端）", async () => {
    const date = addDays(today(), -365);
    const r = await save({ date, minutes: 5 });
    expect(r.status).toBe(200);
    const month = await fetchMonth(date.slice(0, 7));
    expect(month.status).toBe(200);
    expect(month.json.entries.map((e) => e.date)).toContain(date);
  });

  it("その月の日記は日付の古い順に返り、ほかの月の日記は混ざらない", async () => {
    const m = today().slice(0, 7);
    const month = await fetchMonth(m);
    const dates = month.json.entries.map((e) => e.date);
    expect(dates.every((d) => d.startsWith(m))).toBe(true);
    expect([...dates].sort()).toEqual(dates);
  });
});

// ---------------------------------------------------------------
// 2. 範囲の外の値
// ---------------------------------------------------------------

describe("2. 範囲の外の値は 400 で断られ、表に何も残らない", () => {
  // 何も書いていない日（ここに書こうとして断られるはず）。1・3 のテストとぶつからないように 100日前にする
  const blank = () => addDays(today(), -100);

  const cases: [label: string, args: () => SaveArgs, message: RegExp][] = [
    ["時間 1441分", () => ({ date: blank(), minutes: 1441 }), /勉強した時間/],
    ["時間 -1分", () => ({ date: blank(), minutes: -1 }), /勉強した時間/],
    ["時間 1.5分（整数でない）", () => ({ date: blank(), minutes: 1.5 }), /小数/],
    ["時間が数字でない文字", () => ({ date: blank(), minutes: "たくさん" }), /勉強した時間/],
    ["1001文字のメモ", () => ({ date: blank(), memo: "あ".repeat(1001) }), /メモ/],
    ["メモが文字でない", () => ({ date: blank(), memo: { text: "x" } }), /メモ/],
    ["気分 great", () => ({ date: blank(), mood: "great" }), /気分/],
    ["明日の日付", () => ({ date: addDays(today(), 1), minutes: 10 }), /./],
    ["366日前の日付", () => ({ date: addDays(today(), -366), minutes: 10 }), /./],
    ["日付の形がちがう", () => ({ date: "2026/11/01", minutes: 10 }), /./],
  ];

  for (const [label, args, message] of cases) {
    it(`${label} は断られ、保存されない`, async () => {
      const input = args();
      const r = await save(input);
      expect(r.status).toBe(400);
      expect((r.json as { error: string }).error).toMatch(message);
      expect(await readDiary(A, input.date)).toBeNull();
    });
  }

  it("1つでも範囲の外があれば、ほかの項目が正しくても何も保存しない", async () => {
    const r = await save({ date: blank(), minutes: 30, mood: "good", memo: "あ".repeat(1001) });
    expect(r.status).toBe(400);
    expect(await readDiary(A, blank())).toBeNull();
  });

  it("1000文字ちょうどのメモは保存できる", async () => {
    const date = addDays(today(), -101);
    const r = await save({ date, memo: "あ".repeat(1000) });
    expect(r.status).toBe(200);
    expect((r.json as DiaryEntry).memo).toHaveLength(1000);
  });

  it("月 2026-13 は読めない（400）", async () => {
    const r = await api.call<{ error: string }>("getMyStudyDiary", { month: "2026-13" }, A);
    expect(r.status).toBe(400);
  });

  it("月の形がちがう・月がない・今月より先・365日前を含む月より前は読めない（400）", async () => {
    const next = addDays(`${today().slice(0, 7)}-01`, 32).slice(0, 7);
    const old = addDays(today(), -400).slice(0, 7);
    for (const month of ["2026-1", "202611", next, old]) {
      const r = await fetchMonth(month);
      expect(r.status, month).toBe(400);
    }
    const none = await api.call("getMyStudyDiary", {}, A);
    expect(none.status).toBe(400);
  });
});

// ---------------------------------------------------------------
// 3. 全部空にすると消える
// ---------------------------------------------------------------

describe("3. 全部空にして保存すると、その日の日記が消える", () => {
  it("時間・気分・メモをすべて空にすると null が返り、表からも消える", async () => {
    const date = addDays(today(), -2);
    await save({ date, minutes: 20 });
    expect(await readDiary(A, date)).not.toBeNull();
    const r = await save({ date, minutes: null, mood: null, memo: "   " });
    expect(r).toEqual({ status: 200, json: null });
    expect(await readDiary(A, date)).toBeNull();
  });

  it("書いていない日を全部空で保存しても、エラーにならず null が返る", async () => {
    const r = await save({ date: addDays(today(), -3), mood: "", memo: "" });
    expect(r).toEqual({ status: 200, json: null });
  });
});

// ---------------------------------------------------------------
// 4. ほかの人の日記は読めない・書き換えられない
// ---------------------------------------------------------------

describe("4. ほかの人の日記は読めない・書き換えられない", () => {
  it("B の getMyStudyDiary に、A の日記は出ない", async () => {
    await save({ date: today(), minutes: 15, memo: "A の日記" }, A);
    const month = await fetchMonth(today().slice(0, 7), B);
    expect(month.status).toBe(200);
    expect(month.json.entries).toEqual([]);
  });

  it("本文に userId を入れても無視される（B が userId: A を送っても、読めるのは B の分だけ）", async () => {
    const r = await api.call<StudyDiaryMonth>("getMyStudyDiary", { month: today().slice(0, 7), userId: A }, B);
    expect(r.status).toBe(200);
    expect(r.json.entries).toEqual([]);
  });

  it("B が同じ日付で保存しても、A の日記は書き換わらない（B 自身の日記ができる）", async () => {
    await save({ date: today(), minutes: 99, memo: "B の日記" }, B);
    expect((await readDiary(A, today()))?.memo).toBe("A の日記");
    expect((await readDiary(B, today()))?.memo).toBe("B の日記");
    expect((await readDiary(B, today()))?.userId).toBe(B);
  });

  it("B が本文に A の userId・id を入れて保存しても、A の日記は書き換わらない", async () => {
    await save({ date: today(), minutes: 1, memo: "なりすまし", userId: A, id: diaryId(A, today()) }, B);
    expect((await readDiary(A, today()))?.memo).toBe("A の日記");
    expect((await readDiary(B, today()))?.memo).toBe("なりすまし");
  });

  it("B が全部空で保存して消しても、消えるのは B の日記だけ（A の日記は残る）", async () => {
    const r = await save({ date: today(), userId: A }, B);
    expect(r.json).toBeNull();
    expect(await readDiary(B, today())).toBeNull();
    expect((await readDiary(A, today()))?.memo).toBe("A の日記");
  });

  it("万一、本人の id の行が別の人のものだったら、書き換えずに 409 で断り、全部空の保存でも消さない（念のための守り）", async () => {
    /*
      ふつうは id に本人の ID が入っているので起きませんが、ON CONFLICT … DO UPDATE の WHERE（本人の行か）と、
      DELETE の userId の条件が本当に効いているかを、わざと「A の id なのに userId がちがう行」を入れて確かめます
      （今の Lambda の ConditionExpression "attribute_not_exists(id) OR userId = :sub" と同じ守り）。
    */
    const date = addDays(today(), -7);
    const at = new Date().toISOString();
    await api.db
      .prepare(
        `INSERT INTO StudyDiary (id, userId, date, minutes, mood, memo, createdAt, updatedAt)
         VALUES (?, 'someone-else', ?, 5, NULL, '他人の行', ?, ?)`,
      )
      .bind(diaryId(A, date), date, at, at)
      .run();

    const r = await save({ date, minutes: 30, memo: "上書きしたい" }, A);
    expect(r.status).toBe(409);
    expect(await readDiary(A, date)).toMatchObject({ userId: "someone-else", minutes: 5, memo: "他人の行" });

    const del = await save({ date }, A);
    expect(del).toEqual({ status: 200, json: null });
    expect(await readDiary(A, date)).toMatchObject({ userId: "someone-else", memo: "他人の行" });

    // A の月の一覧にも出ない（読むときも userId で絞っている）
    const month = await fetchMonth(date.slice(0, 7), A);
    expect(month.json.entries.map((e) => e.date)).not.toContain(date);
  });

  it("A 本人は自分の日記を読める", async () => {
    const month = await fetchMonth(today().slice(0, 7), A);
    expect(month.json.entries.find((e) => e.date === today())?.memo).toBe("A の日記");
  });
});

// ---------------------------------------------------------------
// 5. ゲストと、直接書く入口
// ---------------------------------------------------------------

describe("5. ゲストは呼べない。表を直接書く入口はない", () => {
  it("ゲストは getMyStudyDiary・saveStudyDiary を呼べない（401）。表にも何も書かれない", async () => {
    const before = await api.db.prepare("SELECT COUNT(*) AS n FROM StudyDiary").first<{ n: number }>();
    // 3つめの引数（呼んだ人）を渡さずに呼ぶと、ゲストとして呼んだことになる
    const r1 = await api.call("getMyStudyDiary", { month: today().slice(0, 7) });
    const r2 = await api.call("saveStudyDiary", { date: today(), minutes: 10, mood: null, memo: null });
    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    const after = await api.db.prepare("SELECT COUNT(*) AS n FROM StudyDiary").first<{ n: number }>();
    expect(after?.n).toBe(before?.n);
  });

  it("日記を直接作る・書き換える・消す操作はない（404）。書けるのは saveStudyDiary だけ", async () => {
    for (const op of ["createStudyDiary", "updateStudyDiary", "deleteStudyDiary", "getStudyDiary", "listStudyDiaries"]) {
      const r = await api.call(op, { id: diaryId(A, today()), userId: A, date: today() }, A);
      expect(r.status, op).toBe(404);
    }
  });
});

// ---------------------------------------------------------------
// 6. その日に解いた問題
// ---------------------------------------------------------------

describe("6. その日に解いた問題の数", () => {
  it("解答の記録が1件増えると、今日の daily.answered が1増える（正解なら correct も1増える）", async () => {
    const m = today().slice(0, 7);
    const before = (await fetchMonth(m)).json.daily.find((d) => d.date === today()) ?? { answered: 0, correct: 0 };
    await addAnswer(A, new Date().toISOString(), true);
    const after = (await fetchMonth(m)).json.daily.find((d) => d.date === today());
    expect(after).toMatchObject({ date: today(), answered: before.answered + 1, correct: before.correct + 1 });
  });

  it("練習のセットの提出のように何件もまとめて増えると、その数だけ増える（不正解・未解答も「解いた」に数える）", async () => {
    const m = today().slice(0, 7);
    const before = (await fetchMonth(m)).json.daily.find((d) => d.date === today())?.answered ?? 0;
    const at = new Date().toISOString();
    for (let i = 0; i < 6; i++) await addAnswer(A, at, false);
    const after = (await fetchMonth(m)).json.daily.find((d) => d.date === today())?.answered ?? 0;
    expect(after).toBe(before + 6);
  });

  it("日付は日本の日付で分ける（日本の 0:00 ちょうどはその日、1ミリ秒前は前の日）。月の境目の記録はほかの月に入らない", async () => {
    // 今月の1日の日本の 0:00 ちょうど（UTC では前の月の最後の日の 15:00）と、その1ミリ秒前
    const first = `${today().slice(0, 7)}-01`;
    const start = jstDayStartIso(first);
    const justBefore = new Date(Date.parse(start) - 1).toISOString();
    await addAnswer(B, start, true);
    await addAnswer(B, justBefore, true);

    const thisMonth = await fetchMonth(today().slice(0, 7), B);
    expect(thisMonth.json.daily.find((d) => d.date === first)).toMatchObject({ date: first, answered: 1, correct: 1 });

    const prevDate = addDays(first, -1);
    const prevMonth = await fetchMonth(prevDate.slice(0, 7), B);
    expect(prevMonth.json.daily).toEqual([
      { date: prevDate, answered: 1, correct: 1, byExam: [{ exam: "fe", answered: 1, correct: 1 }] },
    ]);
  });

  it("ほかの人の解答の記録は数えない", async () => {
    const m = today().slice(0, 7);
    const aBefore = (await fetchMonth(m, A)).json.daily;
    await addAnswer(B, new Date().toISOString(), true);
    expect((await fetchMonth(m, A)).json.daily).toEqual(aBefore);
  });

  it("AWS AI・AWS 認定・支援士・G検定の答えも合わせて数え、試験ごとの内わけ（byExam）も返す（2026-12-14）", async () => {
    const C = "diary-all-exams";
    const at = new Date().toISOString();
    await api.db
      .prepare(
        `INSERT INTO AifAnswerHistory (id, userId, questionId, attemptId, mode, chosen, correct, answeredAt, createdAt, updatedAt)
         VALUES ('aif-h-1', ?1, 'aif-0001', NULL, 'single', 'A', 1, ?2, ?2, ?2)`,
      )
      .bind(C, at)
      .run();
    for (const [i, exam] of ["gk", "sc"].entries()) {
      await api.db
        .prepare(
          `INSERT INTO CertAnswerHistory (id, exam, userId, questionId, attemptId, mode, chosen, correct, answeredAt, createdAt, updatedAt)
           VALUES (?1, ?2, ?3, 'q-0001', NULL, 'single', 'A', 0, ?4, ?4, ?4)`,
        )
        .bind(`cert-h-${i}`, exam, C, at)
        .run();
    }
    await addAnswer(C, at, true);
    const day = (await fetchMonth(today().slice(0, 7), C)).json.daily.find((d) => d.date === today());
    // 基本情報1（正解）＋ AWS AI 1（正解）＋ G検定1・支援士1（不正解）
    expect(day).toMatchObject({ date: today(), answered: 4, correct: 2 });
    // 内わけ：4つとも1問ずつ（同じ数なので並びは問わない）
    expect([...(day?.byExam ?? [])].sort((a, b) => a.exam.localeCompare(b.exam))).toEqual([
      { exam: "aif", answered: 1, correct: 1 },
      { exam: "fe", answered: 1, correct: 1 },
      { exam: "gk", answered: 1, correct: 0 },
      { exam: "sc", answered: 1, correct: 0 },
    ]);
  });

  it("日記を書いていない人でも、解いた日の記録は返る（日記と解答の記録は別々に読む）", async () => {
    const month = await fetchMonth(today().slice(0, 7), B);
    expect(month.json.entries.filter((e) => e.date === today())).toEqual([]);
    expect(month.json.daily.find((d) => d.date === today())?.answered).toBeGreaterThan(0);
  });
});
