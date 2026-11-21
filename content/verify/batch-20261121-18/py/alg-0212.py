# alg-0212：remain の空欄 a・b に各選択肢を入れて実行し、物理的な衝突の模擬（参照解）と比べる。c は例の戻り値と比べる
import itertools
from pseudo import Array, report

def remain(cars, cond_a, kind_b):
    st = Array([])
    for i in range(1, cars.length + 1):
        x = cars[i]
        alive = True
        while alive and st.length > 0 and cond_a(st, x):
            top = st[st.length]
            if abs(top) < abs(x):
                st.remove_last()
            else:
                if abs(top) == abs(x):
                    if kind_b == "pop":
                        st.remove_last()
                    else:                      # st[stの要素数] ← x
                        st[st.length] = x
                alive = False
        if alive:
            st.append(x)
    return st.to_list()

def reference(cars):
    """参照解：隣り合う「右向き・左向き」の組を見つけては衝突させる（同じ速さなので順序に依らない）"""
    cs = list(cars)
    changed = True
    while changed:
        changed = False
        for k in range(len(cs) - 1):
            if cs[k] > 0 and cs[k + 1] < 0:
                l, r = abs(cs[k]), abs(cs[k + 1])
                if l < r: del cs[k]
                elif l > r: del cs[k + 1]
                else: del cs[k:k + 2]
                changed = True
                break
    return cs

A = {
    "x<0": lambda st, x: x < 0,
    "top*x<0": lambda st, x: st[st.length] * x < 0,
    "top>0 and x<0": lambda st, x: st[st.length] > 0 and x < 0,
}
EX = [3, 6, -2, 4, -4, -7, -5, 5, -1, 2]
TESTS = [EX, [5], [-3], [2, -2], [-2, 2], [1, -1, 3], [5, -3, -6], [-1, -2, 3, 4], [3, 3, -3], [4, -4, 4, -4]]
# 長さ4までの全ての並び（値 ±1〜±3）でも比べる
vals = [-3, -2, -1, 1, 2, 3]
for n in range(1, 5):
    TESTS += [list(t) for t in itertools.product(vals, repeat=n)]

OPTIONS = {
    "ア": ("x<0", "pop", [-7, 5, 2]),
    "イ": ("top*x<0", "pop", [-7]),
    "ウ": ("top>0 and x<0", "set", [3, 6, -4, -7, -5, 5, 2]),
    "エ": ("top>0 and x<0", "pop", [3, -7, -5, 5, 2]),
    "オ": ("top>0 and x<0", "pop", [-7, -5, 5, 2]),
}
print("参照解（例）", reference(EX))
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        bad = [t for t in TESTS if remain(Array(t), A[a], b) != reference(t)]
        ex = remain(Array(EX), A[a], b)
        ok_ab = not bad
        ok_c = ex == c and c == reference(EX)
        notes[mark] = f"a,b：不一致 {len(bad)} 件（例 {bad[:1]}）、例の戻り値 {ex}、c={c} は{'正しい' if ok_c else '誤り'}"
        if ok_ab and ok_c:
            correct.append(mark)
    except Exception as e:
        notes[mark] = f"実行時エラー：{e}"
report(correct, notes)
