"""
alg-0025：二つの整列済み配列の併合（merge）の検証

問題の要約：
  昇順の配列 x と y を併合して昇順の配列を返す関数 merge。値が等しいときは x の要素を先に追加する。
  空欄 a は if の条件、空欄 b は merge({2, 5, 8}, {1, 5, 6, 9}) での「最初の while」の繰返し回数。

確かめ方：
  擬似言語を一行ずつ書き直し、空欄 a に各選択肢の条件を入れて実行する。
  「等しいときは x の要素を先に」を確かめるため、要素を (値, 元の配列名) の組にして、
  出力の並びに x・y のどちらから来たかを残す。最初の while の回数も数え、選択肢の b と比べる。
  境界の入力（空の配列、要素数1、同じ値の並び、片方が全部小さい）でも試す。
"""
from pseudo import Array, report


class Item:
    """値と、どちらの配列から来たかを持つ要素。比較は値だけで行う（擬似言語の整数の比較と同じ結果にするため）"""
    def __init__(self, v, src):
        self.v, self.src = v, src
    def __lt__(self, o): return self.v < o.v
    def __le__(self, o): return self.v <= o.v
    def __ge__(self, o): return self.v >= o.v
    def __repr__(self): return f"{self.v}{self.src}"


def merge(x, y, cond):
    """擬似言語の merge。空欄 a を cond(x, y, i, j) で受け取る。(c, 最初の while の回数) を返す"""
    # 整数型の配列: c ← {}
    c = Array([])
    # 整数型: i ← 1 / 整数型: j ← 1
    i = 1
    j = 1
    first_loops = 0
    # while ((i ≦ xの要素数) and (j ≦ yの要素数))
    while (i <= x.length) and (j <= y.length):
        first_loops += 1
        # if (a)
        if cond(x, y, i, j):
            # cの末尾 に x[i] を追加する / i ← i + 1
            c.append(x[i]); i = i + 1
        else:
            # cの末尾 に y[j] を追加する / j ← j + 1
            c.append(y[j]); j = j + 1
        # endif
    # endwhile
    # while (i ≦ xの要素数)
    while i <= x.length:
        c.append(x[i]); i = i + 1
    # while (j ≦ yの要素数)
    while j <= y.length:
        c.append(y[j]); j = j + 1
    # return c
    return c, first_loops


def tag(vals, src):
    return Array([Item(v, src) for v in vals])


def expected(xs, ys):
    """正しい併合（等しいときは x が先）。安定な整列で、x を前に並べてから値で並べ替えると得られる"""
    return [repr(t) for t in sorted([Item(v, "x") for v in xs] + [Item(v, "y") for v in ys], key=lambda t: t.v)]


CONDS = {
    "ア": (lambda x, y, i, j: x[i] < y[j], 6),
    "イ": (lambda x, y, i, j: x[i] <= y[j], 6),
    "ウ": (lambda x, y, i, j: x[i] <= y[j], 7),
    "エ": (lambda x, y, i, j: x[i] >= y[j], 3),
}
CASES = [
    ([2, 5, 8], [1, 5, 6, 9]),   # 問題文の例
    ([], [1, 2]), ([1, 2], []), ([], []),
    ([3], [3]), ([1, 1, 1], [1, 1]), ([1, 2, 3], [4, 5, 6]), ([4, 5, 6], [1, 2, 3]),
    ([5], [1, 9]),
]

correct, notes = {}, {}
result = []
for mark, (cond, b_val) in CONDS.items():
    try:
        outs = []
        all_ok = True
        for xs, ys in CASES:
            c, n = merge(tag(xs, "x"), tag(ys, "y"), cond)
            got = [repr(t) for t in c]
            outs.append(got)
            if got != expected(xs, ys):
                all_ok = False
        _, loops = merge(tag([2, 5, 8], "x"), tag([1, 5, 6, 9], "y"), cond)
        ex_out = outs[0]
        ok = all_ok and loops == b_val
        notes[mark] = (f"例の出力 {ex_out}、最初の while {loops} 回（選択肢の b は {b_val}）。"
                       f"全ケースで条件（昇順・等しいとき x が先）を満たす：{all_ok}")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    print(mark, notes[mark])
    if ok:
        result.append(mark)
report(result, notes)
