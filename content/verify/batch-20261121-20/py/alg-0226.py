# alg-0226：same（内容の比較）と = （同じインスタンスかの比較）。
# 空欄 a の各式で register を動かし、(1) 毎回の戻り値が関数の説明（会員番号が等しい来場者が
# 既にあれば false）どおりか、(2) main の後の要素数と会員番号の並びが b・c と一致するか、を確かめる
from pseudo import Array, report


class Visitor:
    def __init__(self, n, s):
        self.no = n
        self.name = s

    def same(self, other):
        return self.no == other.no


A_EXPR = {
    "same": lambda roster, k, v: roster[k].same(v),
    "is": lambda roster, k, v: roster[k] is v,     # 擬似言語の x = y（同じインスタンス）
}


def run(a):
    roster = Array([])
    spec_ok = True

    def register(v):
        nonlocal spec_ok
        # 関数の説明どおりの戻り値（呼び出し時点で会員番号が等しい来場者がいるか）
        expected = not any(x.no == v.no for x in roster)
        result = True
        for k in range(1, roster.length + 1):
            if a(roster, k, v):
                result = False
                break
        if result:
            roster.append(v)
        if result != expected:
            spec_ok = False
        return result

    v1 = Visitor(101, "A")
    v2 = Visitor(102, "B")
    v3 = v1
    v4 = Visitor(101, "A")
    register(v1); register(v2); register(v3); register(v4)
    v3.no = 103
    v5 = Visitor(103, "C")
    register(v5); register(v4)
    return spec_ok, roster.length, [x.no for x in roster]


OPTIONS = {
    "ア": ("same", 3, [103, 102, 101]),
    "イ": ("same", 3, [101, 102, 103]),
    "ウ": ("is", 3, [103, 102, 101]),
    "エ": ("is", 4, [103, 102, 101, 103]),
    "オ": ("is", 6, [103, 102, 103, 101, 103, 101]),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    spec_ok, n, nos = run(A_EXPR[a])
    ok = spec_ok and n == b and nos == c
    notes[mark] = (f"a={a}：register が説明どおり={spec_ok}、要素数 {n}、会員番号 {nos}"
                   f"（選択肢の b={b}, c={c}）")
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
