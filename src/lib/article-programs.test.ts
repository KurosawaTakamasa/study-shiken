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

import {
  BUS_STOP_PROGRAM,
  OPEN_BOX_PROGRAM,
  PLANT_CLASS_PROGRAM,
  ROAD_NEIGHBORS_PROGRAM,
  TICKET_QUEUE_PROGRAM,
  TREE_VISIT_PROGRAM,
} from "./article-programs";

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

describe("クラスの記事の例題（鉢植えのクラス Plant）", () => {
  const program = source(PLANT_CLASS_PROGRAM);
  /** main の最後の出力の行。読みまちがいを再現するときに、この行を書きかえる */
  const OUTPUT_LINE = "  p.height と p.times と q.height と q.times をこの順に出力する";

  it("main の出力は 8, 2, 9, 1（p.height・p.times・q.height・q.times。答えのア）", () => {
    expect(runOk(program, "main").output).toEqual(["8", "2", "9", "1"]);
  });

  it("インスタンスの表：main の各行のあとの p と q の中身", () => {
    const result = runPseudo(program, { entry: { name: "main", args: [] } });
    if (!result.ok) throw new Error(result.error.message);
    // main の15〜19行目を実行したあとの p・q（トレースの1行は「その行を実行したあと」の値）
    const rows = result.trace.filter((s) => s.line >= 15 && s.line <= 19).map((s) => [s.line, s.vars.p, s.vars.q]);
    expect(rows).toEqual([
      [15, 'Plant{name: "トマト", height: 5, times: 0}', undefined],
      [16, 'Plant{name: "トマト", height: 5, times: 0}', 'Plant{name: "バジル", height: 3, times: 0}'],
      [17, 'Plant{name: "トマト", height: 7, times: 1}', 'Plant{name: "バジル", height: 3, times: 0}'],
      [18, 'Plant{name: "トマト", height: 7, times: 1}', 'Plant{name: "バジル", height: 9, times: 1}'],
      [19, 'Plant{name: "トマト", height: 8, times: 2}', 'Plant{name: "バジル", height: 9, times: 1}'],
    ]);
  });

  it("コンストラクタの7行目（name ← s）を実行した時点では、times は 0（宣言の ← 0）、height は未定義（8行目で決まる）", () => {
    const result = runPseudo(program, { entry: { name: "main", args: [] } });
    if (!result.ok) throw new Error(result.error.message);
    const first = result.trace.find((s) => s.line === 7);
    expect(first?.vars.times).toBe("0");
    expect(first?.vars.height).toBe("未定義");
  });

  it("メンバ変数を、インスタンスで共有する1つの変数（大域変数）だと読むと、12, 3, 12, 3（選択肢イ）", () => {
    // クラスをやめて、メンバ変数を大域変数に、コンストラクタとメソッドをふつうの手続にした形
    const shared = [
      "大域: 文字列型: name",
      "大域: 整数型: height",
      "大域: 整数型: times ← 0",
      "○init(文字列型: s, 整数型: h)",
      "  name ← s",
      "  height ← h",
      "○grow(整数型: g)",
      "  height ← height ＋ g",
      "  times ← times ＋ 1",
      "○main()",
      '  init("トマト", 5)',
      '  init("バジル", 3)',
      "  grow(2)",
      "  grow(6)",
      "  grow(1)",
      "  height と times と height と times をこの順に出力する",
    ].join("\n");
    expect(runOk(shared, "main").output).toEqual(["12", "3", "12", "3"]);
  });

  it("times だけを共有だと読むと 8, 3, 9, 3（選択肢ウ）", () => {
    const sharedTimes = replaceOnce(
      replaceOnce(replaceOnce(program, "  整数型: times ← 0     // grow を呼んだ回数\n", ""), "クラス: Plant", "大域: 整数型: times ← 0\n\nクラス: Plant"),
      OUTPUT_LINE,
      "  p.height と times と q.height と times をこの順に出力する",
    );
    expect(runOk(sharedTimes, "main").output).toEqual(["8", "3", "9", "3"]);
  });

  it("コンストラクタで決まる height を見落として 0 から始めると、3, 2, 6, 1（選択肢エ）", () => {
    const noCtorHeight = replaceOnce(
      replaceOnce(program, "    height ← h\n", ""),
      "  整数型: height        // 高さ（cm）",
      "  整数型: height ← 0",
    );
    expect(runOk(noCtorHeight, "main").output).toEqual(["3", "2", "6", "1"]);
  });

  it("同じインスタンスを指す2つの変数：r ← p のあとの r.grow(5) で、p.height も 13、p.times も 3 になる（q は 9 のまま）", () => {
    const alias = replaceOnce(
      program,
      OUTPUT_LINE,
      "  Plant: r ← p\n  r.grow(5)\n  p.height と r.height と p.times と q.height をこの順に出力する",
    );
    expect(runOk(alias, "main").output).toEqual(["13", "13", "3", "9"]);
  });

  it("未定義の参照：インスタンスを入れていない変数のメソッドを呼ぶと、その行でエラーになる", () => {
    const undef = replaceOnce(program, OUTPUT_LINE, "  Plant: s\n  s.grow(1)");
    const result = runPseudo(undef, { entry: { name: "main", args: [] } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.line).toBe(21); // s.grow(1) の行
      expect(result.error.message).toContain("未定義");
    }
  });

  it("初めの値がないと：times の「← 0」を消すと、最初の grow で未定義に 1 を足そうとしてエラーになる", () => {
    const noInit = replaceOnce(program, "times ← 0 ", "times ");
    const result = runPseudo(noInit, { entry: { name: "main", args: [] } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.line).toBe(12); // times ← times ＋ 1 の行
  });
});

describe("二分木・グラフの記事の例題1（配列で表した二分木）", () => {
  const program = source(TREE_VISIT_PROGRAM);

  it("visit(1) の出力は S, Q, T, P, R, U（通りがけ順。答えのイ）", () => {
    expect(runOk(program, "visit", [1]).output).toEqual(["S", "Q", "T", "P", "R", "U"]);
  });

  it("呼出しの表：visit を呼ぶ k の順と、出力する k の順", () => {
    const result = runPseudo(program, { entry: { name: "visit", args: [1] }, traceDetail: true });
    if (!result.ok) throw new Error(result.error.message);
    // 4行目（配列の外かどうか）を調べた順 ＝ visit を呼んだ順
    expect(result.trace.filter((s) => s.line === 4).map((s) => s.vars.k)).toEqual([
      "1", "2", "4", "8", "9", "5", "10", "11", "3", "6", "7", "14", "15",
    ]);
    // 5行目（配列の外で戻る）と 8行目（空の文字列で戻る）
    expect(result.trace.filter((s) => s.line === 5).map((s) => s.vars.k)).toEqual(["8", "9", "10", "11", "14", "15"]);
    expect(result.trace.filter((s) => s.line === 8).map((s) => s.vars.k)).toEqual(["6"]);
    // 11行目（出力）の k の順
    expect(result.trace.filter((s) => s.line === 11).map((s) => s.vars.k)).toEqual(["4", "2", "5", "1", "3", "7"]);
  });

  it("配列の順にそのまま読むと P, Q, R, S, T, U（選択肢ア）", () => {
    const inOrder = TREE_VISIT_PROGRAM[0].match(/"[^"]*"/g)!.map((t) => t.slice(1, -1)).filter((t) => t !== "");
    expect(inOrder).toEqual(["P", "Q", "R", "S", "T", "U"]);
  });

  it("出力の行を呼出しの前に置くと P, Q, S, T, R, U（行きがけ順。選択肢ウ）、後ろに置くと S, T, Q, U, R, P（帰りがけ順。選択肢エ）", () => {
    const pre = replaceOnce(program, "  visit(2 × k)\n  tree[k] を出力する\n", "  tree[k] を出力する\n  visit(2 × k)\n");
    expect(runOk(pre, "visit", [1]).output).toEqual(["P", "Q", "S", "T", "R", "U"]);
    const post = replaceOnce(program, "  tree[k] を出力する\n  visit(2 × k ＋ 1)", "  visit(2 × k ＋ 1)\n  tree[k] を出力する");
    expect(runOk(post, "visit", [1]).output).toEqual(["S", "T", "Q", "U", "R", "P"]);
  });

  it("子がないときの値：空の文字列の確かめ（7〜9行目）がないと、R の前に空の文字列が出力される", () => {
    const noEmpty = replaceOnce(program, '  if (tree[k] ＝ "")       // 空の文字列：節がない\n    return\n  endif\n', "");
    expect(runOk(noEmpty, "visit", [1]).output).toEqual(["S", "Q", "T", "P", "", "R", "U"]);
  });

  it("配列の外の確かめ（4〜6行目）がないと、葉の子（要素番号8）を読もうとしてエラーになる", () => {
    const noRange = replaceOnce(program, "  if (k ＞ treeの要素数)   // 配列の外：節がない\n    return\n  endif\n", "");
    const result = runPseudo(noRange, { entry: { name: "visit", args: [1] } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain("範囲の外");
  });

  it("要素番号が0から始まるときは、根が0、子は 2k ＋ 1 と 2k ＋ 2 になり、出力は同じ", () => {
    const zeroBased = replaceOnce(
      replaceOnce(program, "k ＞ treeの要素数", "k ＞ treeの要素数 － 1"),
      "  visit(2 × k)\n  tree[k] を出力する\n  visit(2 × k ＋ 1)",
      "  visit(2 × k ＋ 1)\n  tree[k] を出力する\n  visit(2 × k ＋ 2)",
    );
    const result = runPseudo(zeroBased, { entry: { name: "visit", args: [0] }, arrayBase: 0 });
    if (!result.ok) throw new Error(result.error.message);
    expect(result.output).toEqual(["S", "Q", "T", "P", "R", "U"]);
  });
});

describe("二分木・グラフの記事の例題2（隣接行列）", () => {
  const program = source(ROAD_NEIGHBORS_PROGRAM);

  it("neighbors(3) の出力は 2, 4, 5、戻り値は 3（答えのア）", () => {
    const result = runOk(program, "neighbors", [3]);
    expect(result.output).toEqual(["2", "4", "5"]);
    expect(result.returnValue).toBe(3);
  });

  it("ほかの地点：neighbors(1) は 2, 4 で 2、neighbors(4) は 1, 3 で 2", () => {
    const one = runOk(program, "neighbors", [1]);
    expect([one.output, one.returnValue]).toEqual([["2", "4"], 2]);
    const four = runOk(program, "neighbors", [4]);
    expect([four.output, four.returnValue]).toEqual([["1", "3"], 2]);
  });

  it("向きのない辺なので、road[i, j] と road[j, i] はどれも同じ値（行列が対称）", () => {
    const check = `${program}\n\n○整数型: asymmetric()\n  整数型: i, k\n  整数型: d ← 0\n  for (i を 1 から roadの行数 まで 1 ずつ増やす)\n    for (k を 1 から roadの列数 まで 1 ずつ増やす)\n      if (road[i, k] ≠ road[k, i])\n        d ← d ＋ 1\n      endif\n    endfor\n  endfor\n  return d`;
    expect(runOk(check, "asymmetric").returnValue).toBe(0);
  });

  it("トレース表：j が 1〜5 のときの road[3, j] と c", () => {
    const result = runPseudo(program, { entry: { name: "neighbors", args: [3] } });
    if (!result.ok) throw new Error(result.error.message);
    // 11行目（if の条件を調べる）に来たときの j と c
    expect(result.trace.filter((s) => s.line === 11).map((s) => [s.vars.j, s.vars.c])).toEqual([
      ["1", "0"], ["2", "0"], ["3", "1"], ["4", "1"], ["5", "2"],
    ]);
  });

  it("番号ではなく行列の値を出力すると 0, 1, 0, 1, 1（選択肢イ）", () => {
    const values = replaceOnce(program, "    if (road[v, j] ＝ 1)\n      j を出力する\n", "    road[v, j] を出力する\n    if (road[v, j] ＝ 1)\n");
    expect(runOk(values, "neighbors", [3]).output).toEqual(["0", "1", "0", "1", "1"]);
  });

  it("c ← c ＋ 1 を if の外で数えると、戻り値は 5（選択肢ウ）", () => {
    const outside = replaceOnce(program, "      c ← c ＋ 1\n    endif\n", "    endif\n    c ← c ＋ 1\n");
    const result = runOk(outside, "neighbors", [3]);
    expect([result.output, result.returnValue]).toEqual([["2", "4", "5"], 5]);
  });

  it("地点の番号を0から数えると思いこむと 1, 3, 4（選択肢エ）", () => {
    const shifted = replaceOnce(program, "      j を出力する", "      j － 1 を出力する");
    expect(runOk(shifted, "neighbors", [3]).output).toEqual(["1", "3", "4"]);
  });
});
