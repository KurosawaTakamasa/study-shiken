/*
  ================================================================
  playground-trace：トレース表で「値が変わったセル」を決めるための計算
  ================================================================
  擬似言語を動かす画面（src/app/playground/TraceTable.tsx）のトレース表は、
  前の値から変わったセルに印を付けます。このファイルは、その「前の値」をどの行から取るかを決めます。
  画面の部品から切り離して、ふつうの関数にしてあるのは、単体テスト（playground-trace.test.ts）で
  確かめやすくするためです。

  ■ なぜ「すぐ上の行」ではいけないのか
    トレース表の各行に出る変数は、「その行で見えている変数」です。手続を呼ぶと、そのあとの行は
    呼ばれた手続の中の変数（引数など）に入れ替わり、手続から戻ると、呼び出し元の変数に戻ります。
    すぐ上の行と比べると、呼んだ直後・戻った直後の行で、ほとんど全部のセルが「変わった」ことになってしまいます。
    かといって「すぐ上の行が同じ手続のときだけ比べる」にすると、今度は
      y ← gcd(84, 36)
    のように、関数の結果を代入した行（すぐ上の行は gcd の中）で、y が変わったのに印が付きません。
    そこで、「同じ呼出しの中で、1つ前に記録した行」を探して、その行と比べます。
    （「同じ手続の同じ段」で探すのでも足りません。fib(n − 1) + fib(n − 2) の2つの fib は、
    手続も段も同じですが、別の呼出しです。そのため、実行エンジンが付ける呼出しの通し番号 call を使います。）

  ■ ステップ実行でも同じ決まりを使う（2026-11-21 に追加）
    1行ずつ進めて見る「ステップ実行」（src/app/playground/TraceStepper.tsx）も、変数の一覧で
    「（変）」の印を付けます。表と一覧で印の付き方が違うと混乱するので、どちらもこのファイルの
    comparisonRows・varChanged・stepVariables で決めます（「どこ」の文字 whereLabel も共通）。
*/

import type { TraceStep } from "../../shared/pseudo";

/**
 * トレースの各行について、値を比べる相手の行の番号（0 から数える）を求める。
 *
 * 比べる相手は「同じ呼出しの中で、1つ前に記録した行」です。
 * - 手続を呼んで中に入った最初の行には、相手がありません（undefined）。引数は新しく現れた値なので、比べない。
 * - 手続から戻ったあとの行（例：y ← gcd(…) の行）は、呼ぶ前に呼び出し元で記録した行と比べます。
 *   間にはさまった、呼ばれた側の行は飛ばします。
 * - 再帰で同じ名前の n があっても、別の呼出しなら比べません。fib(n − 1) + fib(n − 2) のように、
 *   同じ手続を同じ深さで続けて呼んだときも、2つは別の呼出しなので比べません
 *   （比べると、1つ目の呼出しの n と2つ目の呼出しの n の違いを「n が変わった」と見せてしまうため）。
 *
 * 「同じ呼出し」かどうかは、実行エンジンが各行に付けた呼出しの通し番号（call）で決めます。
 * しくみ：通し番号ごとに「その呼出しで最後に記録した行」を覚えておきます（lastRow）。
 * Map ＝ 「キー → 値」の対応を覚えておく入れ物です。1行あたり一定の手間で求められるので、
 * 何万行のトレースでもブラウザが固まりません。
 *
 * 実行エンジンが通し番号（call）を付けていないトレース（traceDetail を渡さずに実行したもの）では、
 * どの行も同じ呼出し 0 とみなすので、すぐ上の行と比べることになります。
 *
 * @param trace 実行エンジンが記録したトレース
 * @returns trace と同じ長さの配列。i 番目は、i 行目と比べる行の番号（比べないなら undefined）
 */
export function comparisonRows(trace: TraceStep[]): (number | undefined)[] {
  const lastRow = new Map<number, number>(); // 呼出しの通し番号 → その呼出しで最後に記録した行の番号
  return trace.map((step, i) => {
    const call = step.call ?? 0;
    const base = lastRow.get(call); // まだその呼出しの行がなければ undefined（入った最初の行）
    lastRow.set(call, i);
    return base;
  });
}

/**
 * 「どこ」の表示の文字を作る（トレース表の「どこ」の列と、ステップ実行の「どこ」の両方で使う）。
 *
 * @param step トレースの1行
 * @returns 主プログラムなら「主」、手続・関数の中なら「gcd（2段目）」のような文字
 *
 * traceDetail なしで実行したトレース（proc・depth がない）では「主」になります。
 * 呼び出す側は、depth があるかどうかを見て、そもそも「どこ」を出すかどうかを決めます。
 */
export function whereLabel(step: TraceStep): string {
  if (step.proc === null || step.proc === undefined || step.depth === undefined || step.depth === 0) return "主";
  return `${step.proc}（${step.depth}段目）`;
}

/**
 * ある変数の値が、比べる相手の行から変わったか（または、相手の行にはなく新しく現れたか）。
 *
 * @param prev 比べる相手の行（comparisonRows で求めた行）
 * @param step この行
 * @param name 変数の名前
 * @returns 変わった・新しく現れたなら true。この行で見えていない変数なら false
 *
 * 値は表示用の文字列（"{1, 2, 3}" など）どうしで比べます。配列の中の1つの要素が変わったときも、
 * 文字列が変わるので「変わった」と分かります。
 */
export function varChanged(prev: TraceStep, step: TraceStep, name: string): boolean {
  const now = step.vars[name];
  if (now === undefined) return false; // この行で見えていない変数は、印を付けない
  return prev.vars[name] !== now; // 相手の行になければ undefined なので、「新しく現れた」も true になる
}

/** ステップ実行で見せる、変数1つ分（名前・値・前の手順から変わったか） */
export type StepVariable = {
  name: string;
  value: string;
  changed: boolean;
};

/**
 * ステップ実行で見せる「その手順の時点の変数の一覧」を作る。
 *
 * @param step いま見ている手順（トレースの1行）
 * @param prev 比べる相手の手順（comparisonRows で求めた行。トレース表と同じ相手と比べるので、
 *             表と一覧で「変わった」がずれません）。相手がない（最初の手順・手続に入った最初の手順）ときは undefined
 * @returns その手順で見えている変数を、記録された順に並べたもの。changed は、相手から値が変わった・
 *          新しく現れたときに true。相手がないときは、どれも false（比べるものがないので、印を付けない）
 */
export function stepVariables(step: TraceStep, prev: TraceStep | undefined): StepVariable[] {
  return Object.keys(step.vars).map((name) => ({
    name,
    value: step.vars[name],
    changed: prev !== undefined && varChanged(prev, step, name),
  }));
}
