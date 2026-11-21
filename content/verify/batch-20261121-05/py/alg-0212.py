# alg-0212：remain の空欄 a・b に各選択肢を入れて実行。全ての入力で正しい結果（素朴なシミュレーションと一致）になり、
# かつ c が問題文の呼出しの戻り値と一致するものを選ぶ。
import itertools
from pseudo import Array, report


def remain(cars, a, b):
    st = Array([])
    for i in range(1, cars.length + 1):
        x = cars[i]
        alive = True
        guard = 0
        while alive == True and st.length > 0 and a(st, x):
            guard += 1
            if guard > 1000:
                raise RuntimeError("終わらない繰返し")
            top = st[st.length]
            if abs(top) < abs(x):
                st.remove_last()
            else:
                if abs(top) == abs(x):
                    b(st, x)
                alive = False
        if alive == True:
            st.append(x)
    return st.to_list()


def brute(cars):
    """素朴なシミュレーション：隣り合う「右向き・左向き」の組を見つけては、ぶつけるのを繰り返す"""
    s = list(cars)
    changed = True
    while changed:
        changed = False
        for k in range(len(s) - 1):
            if s[k] > 0 and s[k + 1] < 0:
                l, r = abs(s[k]), abs(s[k + 1])
                if l > r:
                    del s[k + 1]
                elif l < r:
                    del s[k]
                else:
                    del s[k:k + 2]
                changed = True
                break
    return s


def a_neg(st, x): return x < 0
def a_ok(st, x): return st[st.length] > 0 and x < 0
def a_mul(st, x): return st[st.length] * x < 0
def b_del(st, x): st.remove_last()
def b_set(st, x): st[st.length] = x

OPTIONS = {
    "ア": (a_neg, b_del, [-7, 5, 2]),
    "イ": (a_ok, b_set, [3, 6, -4, -7, -5, 5, 2]),
    "ウ": (a_mul, b_del, [-7]),
    "エ": (a_ok, b_del, [-7, -5, 5, 2]),
    "オ": (a_ok, b_del, [3, -7, -5, 5, 2]),
}
EX = [3, 6, -2, 4, -4, -7, -5, 5, -1, 2]
# 境界の入力も含めて、重さ1〜3・長さ0〜5の全ての並びを試す
CASES = [[]]
for n in range(1, 6):
    for t in itertools.product([-3, -2, -1, 1, 2, 3], repeat=n):
        CASES.append(list(t))
assert brute(EX) == [-7, -5, 5, 2]

correct, notes = {}, {}
correct = []
for mark, (a, b, c) in OPTIONS.items():
    try:
        got_ex = remain(Array(EX), a, b)
        bad = None
        for cs in CASES:
            if remain(Array(cs), a, b) != brute(cs):
                bad = cs
                break
        ok = bad is None and got_ex == c
        notes[mark] = f"例の戻り値 {got_ex}、選択肢の c {c}、" + ("全入力で正しい" if bad is None else f"反例 {bad}: {remain(Array(bad), a, b)} ≠ {brute(bad)}")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
