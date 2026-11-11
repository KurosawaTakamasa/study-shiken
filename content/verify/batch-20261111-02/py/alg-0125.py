# alg-0125 二分探索挿入ソート。空欄 a に各条件を入れて、findPos が「key より大きい最初の要素番号」を返すか、
# 整列できるか、例の cmp が b と一致するかを確かめる。
import itertools
from pseudo import Array, div, report

def run(vals, cond):
    data = Array(vals)
    cmp = [0]
    def findPos(key, r):
        lo, hi = 1, r + 1
        while lo < hi:
            mid = div(lo + hi, 2)
            cmp[0] += 1
            if cond(data[mid], key):
                lo = mid + 1
            else:
                hi = mid
        return lo
    for i in range(2, data.length + 1):
        key = data[i]
        p = findPos(key, i - 1)
        for j in range(i, p, -1):          # j を i から p + 1 まで減らす
            data[j] = data[j - 1]
        data[p] = key
    return data, cmp[0], findPos

def findpos_spec_ok(cond):
    # 昇順の列（同じ値を含む）で、仕様どおり「key より大きい最初の番号、なければ r+1」を返すか
    for arr in ([1], [2, 2, 2], [1, 3, 3, 5], [1, 2, 4, 4, 4, 7]):
        _, _, fp = run(arr, lambda a, b: True)  # data を arr で作るだけ（並べ替え後も昇順のまま）
        d, _, fp = run(arr, cond)
        for key in range(0, 9):
            want = next((i + 1 for i, v in enumerate(arr) if v > key), len(arr) + 1)
            if fp(key, len(arr)) != want:
                return False, (arr, key, fp(key, len(arr)), want)
    return True, None

def stable_ok(cond):
    # 安定性：(値, 元の位置) の組で確かめる。値だけ比べるよう、比較用のクラスを使う
    class V:
        def __init__(s, v, t): s.v, s.t = v, t
        def __lt__(s, o): return s.v < o.v
        def __le__(s, o): return s.v <= o.v
        def __gt__(s, o): return s.v > o.v
        def __ge__(s, o): return s.v >= o.v
    vals = [V(v, t) for t, v in enumerate([5, 8, 1, 6, 8, 2, 7, 5, 1])]
    d, _, _ = run(vals, cond)
    got = [(x.v, x.t) for x in d]
    return got == sorted(got, key=lambda p: (p[0], p[1]))

CONDS = {
    "lt": lambda a, k: a < k,
    "le": lambda a, k: a <= k,
    "ge": lambda a, k: a >= k,
}
EX = [5, 8, 1, 6, 8, 2, 7]
OPTIONS = {"ア": ("lt", 13), "イ": ("lt", 14), "ウ": ("le", 14), "エ": ("ge", 13), "オ": ("le", 13)}
correct, notes = [], {}
for m, (c, b) in OPTIONS.items():
    d, cnt, _ = run(EX, CONDS[c])
    sorted_ok = all(run(list(p), CONDS[c])[0].to_list() == sorted(p)
                    for n in range(1, 6) for p in itertools.product(range(3), repeat=n))
    spec_ok, bad = findpos_spec_ok(CONDS[c])
    st = stable_ok(CONDS[c])
    ok = spec_ok and sorted_ok and d.to_list() == sorted(EX) and cnt == b
    notes[m] = (f"a={c}: 例の結果={d.to_list()}, cmp={cnt}, b一致={cnt == b}, 整列できる={sorted_ok}, "
                f"findPosが仕様どおり={spec_ok}{'' if spec_ok else ' 反例' + str(bad)}, 安定={st}")
    if ok:
        correct.append(m)
report(correct, notes)
