/*
  src/lib/article-programs.ts（解説記事の例題のプログラム）の単体テスト。

  記事に書いた答え・トレース表・選択肢の値が、本当にそのとおりになるかを、実行エンジン（shared/pseudo の runPseudo）で
  動かして確かめます。記事の文は人が読んで書いたものなので、プログラムを少し直しただけで、答えとずれてしまうことがあります。
  このテストがあれば、ずれたときにすぐ気づけます。

  ■ 選択肢（まちがいの答え）も確かめる理由
    記事では「この読みまちがいをすると、この選択肢を選んでしまう」と説明しています。
    その説明が本当かどうかも、プログラムを読みまちがえたとおりに書きかえて動かし、確かめています。
*/
import { describe, expect, it } from "vitest";

import { runPseudo, type RunResult } from "../../shared/pseudo";

import { BUS_STOP_PROGRAM, OPEN_BOX_PROGRAM, TICKET_QUEUE_PROGRAM } from "./article-programs";

/** 行の配列を、1つのプログラムの文字にする */
const source = (lines: readonly string[]) => lines.join("\n");

/**
 * プログラムを、指定した手続から実行する。
 * 実行に失敗したら、テストの失敗の文にエラーの内容が出るようにする。
 *
 * @param text プログラム
 * @param name 最初に呼ぶ手続・関数の名前
 * @param args 引数
 * @returns 実行の結果（成功したもの）
 */
function runOk(text: string, name: string, args: (number | string)[] = []): Extract<RunResult, { ok: true }> {
  const result = runPseudo(text, { entry: { name, args } });
  if (!result.ok) throw new Error(`実行に失敗しました：${result.error.message}`);
  return result;
}

/**
 * プログラムの一部を書きかえる（読みまちがいを再現するため）。
 * 書きかえる文字が見つからないときはエラーにする（プログラムを直したのに、テストを直し忘れたときに気づくため）。
 */
function replaceOnce(text: string, from: string, to: string): string {
  if (!text.includes(from)) throw new Error(`「${from}」がプログラムにありません`);
  return text.replace(from, to);
}

describe("再帰の記事の例題（openBox）", () => {
  const program = source(OPEN_BOX_PROGRAM);

  it("openBox(1) の出力は 1, 2, 3, 30, 20, 10（答えのイ）", () => {
    expect(runOk(program, "openBox", [1]).output).toEqual(["1", "2", "3", "30", "20", "10"]);
  });

  it("呼出しの表：深さ1〜4まで呼び、深さ4（k ＝ 4）は3行目で何も出力せずに戻る", () => {
    // traceDetail ＝ トレースの各行に、どの呼出しの何段目かを付ける設定
    const result = runPseudo(program, { entry: { name: "openBox", args: [1] }, traceDetail: true });
    if (!result.ok) throw new Error(result.error.message);
    const depthOfK = new Map(result.trace.map((s) => [s.vars.k, s.depth]));
    expect(Object.fromEntries(depthOfK)).toEqual({ "1": 1, "2": 2, "3": 3, "4": 4 });
    // k ＝ 4 の呼出しで実行したのは、2行目（条件を調べる）と3行目（return）だけ
    expect(result.trace.filter((s) => s.vars.k === "4").map((s) => s.line)).toEqual([2, 3]);
    // 7行目（戻った後の出力）は、k が 3 → 2 → 1 の順に実行される
    expect(result.trace.filter((s) => s.line === 7).map((s) => s.vars.k)).toEqual(["3", "2", "1"]);
  });

  it("小さい呼出しから試す：openBox(4) は何も出力せず、openBox(3) は 3, 30、openBox(2) は 2, 3, 30, 20", () => {
    expect(runOk(program, "openBox", [4]).output).toEqual([]);
    expect(runOk(program, "openBox", [3]).output).toEqual(["3", "30"]);
    expect(runOk(program, "openBox", [2]).output).toEqual(["2", "3", "30", "20"]);
  });

  it("6行目の呼出しを7行目のあとに読むと（呼出しを後回しにすると）、ウ（1, 10, 2, 20, 3, 30）になる", () => {
    const swapped = replaceOnce(program, "  openBox(k ＋ 1)\n  k × 10 を出力する", "  k × 10 を出力する\n  openBox(k ＋ 1)");
    expect(runOk(swapped, "openBox", [1]).output).toEqual(["1", "10", "2", "20", "3", "30"]);
  });

  it("戻ったあとの処理（7行目）を忘れると、1, 2, 3 で終わってしまう", () => {
    const forget = source(OPEN_BOX_PROGRAM.slice(0, 6));
    expect(runOk(forget, "openBox", [1]).output).toEqual(["1", "2", "3"]);
  });

  it("終わる条件を見落として k ＝ 4 でも出力すると考えると、エ（1, 2, 3, 4, 40, 30, 20, 10）になる", () => {
    expect(runOk(replaceOnce(program, "k ＞ 3", "k ＞ 4"), "openBox", [1]).output).toEqual([
      "1", "2", "3", "4", "40", "30", "20", "10",
    ]);
  });

  it("終わる条件がないと、呼出しが深くなりすぎて止まる", () => {
    const noEnd = source([OPEN_BOX_PROGRAM[0], ...OPEN_BOX_PROGRAM.slice(4)]);
    const result = runPseudo(noEnd, { entry: { name: "openBox", args: [1] } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.kind).toBe("limit");
  });
});

describe("スタック・キュー・連結リストの記事の例題1（番号札のキュー）", () => {
  const program = source(TICKET_QUEUE_PROGRAM);

  /*
    main のあとで、キューの中身（ticket[front] から ticket[rear] まで）と front・rear を出力する手続を足して動かす。
    大域変数は1回の実行の中で残るので、main のあとの値を読めます。
    返すのは、main の出力（4, 9）を除いた、そのあとの出力です。
  */
  const afterMain = (text: string, contents: string) =>
    runOk(
      `${text}\n\n○check()\n  整数型: i\n  main()\n  front と rear をこの順に出力する\n${contents}`,
      "check",
    ).output.slice(2);

  it("main の出力は 4, 9。最後にキューに入っているのは 6, 1（front ＝ 3、rear ＝ 4）。配列の中身は {4, 9, 6, 1, 0, 0} のまま", () => {
    expect(runOk(program, "main").output).toEqual(["4", "9"]);
    const out = afterMain(
      program,
      "  for (i を front から rear まで 1 ずつ増やす)\n    ticket[i] を出力する\n  endfor\n  ticket を出力する",
    );
    expect(out).toEqual(["3", "4", "6", "1", "{4, 9, 6, 1, 0, 0}"]);
  });

  it("トレース表：addTicket・callTicket のたびの front と rear", () => {
    const result = runPseudo(program, { entry: { name: "main", args: [] } });
    if (!result.ok) throw new Error(result.error.message);
    // main の行（19〜24行目）を実行したあとの front・rear（main の次の行に来たときの値）
    const atMainLines = result.trace.filter((s) => s.line >= 19 && s.line <= 24).map((s) => [s.line, s.vars.front, s.vars.rear]);
    expect(atMainLines).toEqual([
      [19, "1", "1"],
      [20, "1", "2"],
      [21, "2", "2"],
      [22, "2", "3"],
      [23, "2", "4"],
      [24, "3", "4"],
    ]);
  });

  it("同じ操作をスタック（最後に入れたものから取り出す）として読むと、出力は 9, 1、残るのは 4, 6（選択肢ウ）", () => {
    const asStack = replaceOnce(
      replaceOnce(program, "  x ← ticket[front]\n  front ← front ＋ 1", "  x ← ticket[rear]\n  rear ← rear － 1"),
      "if (front ＞ rear)",
      "if (rear ＜ 1)",
    );
    expect(runOk(asStack, "main").output).toEqual(["9", "1"]);
    const out = afterMain(asStack, "  for (i を 1 から rear まで 1 ずつ増やす)\n    ticket[i] を出力する\n  endfor");
    expect(out).toEqual(["1", "2", "4", "6"]); // front ＝ 1 のまま、rear ＝ 2。残りは ticket[1]・ticket[2]
  });

  it("空のときの扱い：キューが空になったあとの callTicket は －1 を返す。空の確かめがないと、残っている 0 を取り出してしまう", () => {
    const more = "  callTicket() を出力する\n  callTicket() を出力する\n  callTicket() を出力する";
    expect(afterMain(program, more).slice(2)).toEqual(["6", "1", "-1"]); // slice(2) ＝ front・rear の2つを飛ばす
    const noCheck = replaceOnce(program, "  if (front ＞ rear)   // キューが空のとき\n    return －1\n  endif\n", "");
    expect(afterMain(noCheck, more).slice(2)).toEqual(["6", "1", "0"]);
  });
});

describe("スタック・キュー・連結リストの記事の例題1（番号札のキュー）：配列の大きさ", () => {
  it("ticket は要素数6なので、7回目の addTicket は要素番号の範囲の外になって止まる", () => {
    const sevenTimes = `${source(TICKET_QUEUE_PROGRAM)}\n\n○fill()\n  整数型: i\n  for (i を 1 から 7 まで 1 ずつ増やす)\n    addTicket(i)\n  endfor`;
    const result = runPseudo(sevenTimes, { entry: { name: "fill", args: [] } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.line).toBe(7); // ticket[rear] ← x の行
      expect(result.error.message).toContain("範囲の外");
    }
  });
});

describe("スタック・キュー・連結リストの記事の例題2（停留所の連結リスト）", () => {
  const program = source(BUS_STOP_PROGRAM);

  it("main の出力は 市役所, 病院, 公園（答えのイ）", () => {
    expect(runOk(program, "main").output).toEqual(["市役所", "病院", "公園"]);
  });

  it("31行目（先頭を外す行）がなければ 駅前, 市役所, 病院, 公園", () => {
    const keepFirst = replaceOnce(program, "  first ← first.next   // 先頭の要素を外す\n", "");
    expect(runOk(keepFirst, "main").output).toEqual(["駅前", "市役所", "病院", "公園"]);
  });

  it("参照の付け替えの順：先に last ← e を実行すると、元の末尾から新しい要素へつながらず、出力は 公園 だけになる（選択肢エ）", () => {
    // 18行目の last ← e を、12行目のすぐ後（16行目の last.next ← e より前）に動かす
    const wrongOrder = replaceOnce(
      replaceOnce(program, "  Stop: e ← Stop(s)\n", "  Stop: e ← Stop(s)\n  last ← e\n"),
      "  endif\n  last ← e\n",
      "  endif\n",
    );
    expect(runOk(wrongOrder, "main").output).toEqual(["公園"]);
    // 先頭を外す行がなくても、つながっているのは 駅前 だけ
    const keepFirst = replaceOnce(wrongOrder, "  first ← first.next   // 先頭の要素を外す\n", "");
    expect(runOk(keepFirst, "main").output).toEqual(["駅前"]);
  });

  it("空のときの扱い：if (first が 未定義) がないと、最初の addLast で last.next を読もうとしてエラーになる", () => {
    const noEmptyCheck = replaceOnce(
      program,
      "  if (first が 未定義)   // 空のリストに足すとき\n    first ← e\n  else\n    last.next ← e\n  endif\n",
      "  last.next ← e\n",
    );
    const result = runPseudo(noEmptyCheck, { entry: { name: "main", args: [] } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.line).toBe(13);
  });

  it("リストが空のときに show を呼ぶと、何も出力しない（while の条件が最初から偽）", () => {
    expect(runOk(program, "show").output).toEqual([]);
  });
});
