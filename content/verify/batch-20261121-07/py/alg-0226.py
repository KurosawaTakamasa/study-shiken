# alg-0226：register の空欄 a に「=（同じインスタンス）」と「same（会員番号が等しい）」を入れて main を実行する。
from pseudo import Array, report


class Visitor:
    def __init__(self, n, s):
        self.no = n
        self.name = s

    def same(self, other):
        return self.no == other.no


A_EXPRS = {
    "roster[k] = v": lambda x, v: x is v,
    "roster[k].same(v)": lambda x, v: x.same(v),
}


def run(cond):
    roster = Array([])

    def register(v):
        for k in range(1, roster.length + 1):
            if cond(roster[k], v):
                return False
        roster.append(v)
        return True

    v1 = Visitor(101, "A")
    v2 = Visitor(102, "B")
    v3 = v1
    v4 = Visitor(101, "A")
    register(v1)
    register(v2)
    register(v3)
    register(v4)
    v3.no = 103
    v5 = Visitor(103, "C")
    register(v5)
    register(v4)
    return roster.length, [x.no for x in roster]


OPTIONS = {
    "ア": ("roster[k] = v", 4, [103, 102, 101, 103]),
    "イ": ("roster[k].same(v)", 3, [103, 102, 101]),
    "ウ": ("roster[k].same(v)", 3, [101, 102, 103]),
    "エ": ("roster[k] = v", 3, [103, 102, 101]),
    "オ": ("roster[k] = v", 6, [103, 102, 103, 101, 103, 101]),
}
# 問題文の register の仕様：「v と会員番号が等しい来場者が既にあれば false」→ a は会員番号の比較（same）であるべき。
SPEC_A = "roster[k].same(v)"
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    n, nos = run(A_EXPRS[a])
    ok = (a == SPEC_A) and n == b and nos == c
    notes[mark] = (f"a={a}：実行結果 要素数 {n}，会員番号 {nos}／選択肢 b={b}，c={c}"
                   + ("" if a == SPEC_A else "（a が同じインスタンスかの比較で，会員番号の比較という仕様に合わない）")
                   + f"：{'一致' if ok else '不一致'}")
    if ok:
        correct.append(mark)
report(correct, notes)
