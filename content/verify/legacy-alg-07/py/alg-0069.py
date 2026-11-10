"""
alg-0069：配列 val・nxt で表した単方向リストに，要素を挿入する手続 insertAfter
  nxt[k] ← a，nxt[p] ← b の空欄 a・b を選ぶ。
確かめ方：
  各選択肢を入れて，問題文の例 insertAfter(1,"B",4)，insertAfter(4,"X",5) を実行し，
  先頭（要素番号1）から nxt をたどったリストが A→B→X→C→D になるかを確かめる。
  ほかに，末尾の要素の後ろへの挿入（p=3）も試す（期待 A→C→D→Z）。
  たどるときは，循環（同じ番号に戻る）や未定義の値・範囲の外もエラーとして扱う。
"""
from pseudo import Array, report

UNDEF = None  # 未定義の値


def run(a_fn, b_fn, calls):
    # 大域: 文字型の配列: val ← {"A", "C", "D", 未定義の値, 未定義の値}
    val = Array(["A", "C", "D", UNDEF, UNDEF])
    # 大域: 整数型の配列: nxt ← {2, 3, 0, 未定義の値, 未定義の値}
    nxt = Array([2, 3, 0, UNDEF, UNDEF])

    def insert_after(p, c, k):        # ○insertAfter(整数型: p, 文字型: c, 整数型: k)
        val[k] = c                    #   val[k] ← c
        nxt[k] = a_fn(nxt, p, k)      #   nxt[k] ← a
        nxt[p] = b_fn(nxt, p, k)      #   nxt[p] ← b

    for p, c, k in calls:
        insert_after(p, c, k)

    # 先頭（要素番号1）から末尾（nxt が 0）までたどる
    out, idx, seen = [], 1, set()
    while idx != 0:
        if idx is None:
            raise ValueError("未定義の値の nxt をたどった")
        if idx in seen:
            raise ValueError(f"循環している（要素番号 {idx} に戻った）。途中まで {out}")
        seen.add(idx)
        out.append(val[idx])
        idx = nxt[idx]
    return out


OPTIONS = {
    "ア": (lambda nxt, p, k: k, lambda nxt, p, k: nxt[p]),
    "イ": (lambda nxt, p, k: nxt[k], lambda nxt, p, k: p),
    "ウ": (lambda nxt, p, k: nxt[p], lambda nxt, p, k: k),
    "エ": (lambda nxt, p, k: p, lambda nxt, p, k: k),
}
CASES = [
    ([(1, "B", 4), (4, "X", 5)], ["A", "B", "X", "C", "D"]),  # 問題文の例
    ([(1, "B", 4)], ["A", "B", "C", "D"]),
    ([(3, "Z", 4)], ["A", "C", "D", "Z"]),                     # 末尾への挿入
]

correct, notes = [], {}
for mark, (a_fn, b_fn) in OPTIONS.items():
    results, ok = [], True
    for calls, exp in CASES:
        try:
            got = run(a_fn, b_fn, calls)
            results.append(got)
            ok = ok and got == exp
        except Exception as e:
            results.append(f"エラー：{e}")
            ok = False
    notes[mark] = f"結果 {results}"
    if ok:
        correct.append(mark)
report(correct, notes)
