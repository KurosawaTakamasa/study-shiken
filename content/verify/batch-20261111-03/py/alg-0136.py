# alg-0136：各桁の和を1桁になるまで求める root と呼出し回数
from pseudo import div, mod, report

def make(a):
    st = {"calls": 0}
    def root(n):
        st["calls"] += 1
        if st["calls"] > 1000: raise RecursionError("終わらない")
        if n < 10:
            return n
        return a(root, n)
    return root, st

def ref(n):
    while n >= 10:
        n = sum(int(c) for c in str(n))
    return n

A = {
    "root(n÷10の商) + n mod 10": lambda root, n: root(div(n, 10)) + mod(n, 10),
    "root(n÷10の商 + n mod 10)": lambda root, n: root(div(n, 10) + mod(n, 10)),
    "root((n÷10の商) mod 10 + n mod 10)": lambda root, n: root(mod(div(n, 10), 10) + mod(n, 10)),
}
OPTIONS = {
    "ア": ("root(n÷10の商) + n mod 10", 4),
    "イ": ("root(n÷10の商 + n mod 10)", 3),
    "ウ": ("root(n÷10の商 + n mod 10)", 4),
    "エ": ("root(n÷10の商 + n mod 10)", 5),
    "オ": ("root((n÷10の商) mod 10 + n mod 10)", 3),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        root, st = make(A[a])
        ex = root(987)
        allok = all(make(A[a])[0](x) == ref(x) for x in list(range(0, 3000)) + [99999, 4795, 10, 19, 99])
        root, st = make(A[a]); v = root(4795); calls = st["calls"]
        ok = allok and ex == 6 and calls == b
        notes[mark] = f"a={a}: root(987)={ex}, root(4795)={v}(正 {ref(4795)}), 呼出し回数={calls}, 0〜2999等で正しい={allok}, b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー {e}"
    if ok:
        correct.append(mark)
report(correct, notes)
