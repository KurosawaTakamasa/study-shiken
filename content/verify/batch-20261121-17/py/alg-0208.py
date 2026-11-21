# alg-0208：空欄 a・b の各組合せで hasLoop を実行し、例と、全探索（小さなグラフ）で一巡の有無を正しく判定するか確かめる
from pseudo import Array, report
import itertools, sys
sys.setrecursionlimit(10000)

class Endless(Exception): pass

def has_loop(pre, a, b):
    n = pre.length
    state = Array([0] * n)
    calls = {"n": 0}
    def visit(u):
        calls["n"] += 1
        if calls["n"] > 5000: raise Endless("visit の呼出しが終わらない")
        state[u] = 1
        for i in range(1, pre[u].length + 1):
            v = pre[u][i]
            if a(state, v):
                return True
            if state[v] == 0:
                if visit(v):
                    return True
        b(state, u)
        return False
    for u in range(1, n + 1):
        if state[u] == 0:
            if visit(u):
                return True
    return False

def mk(lst): return Array([Array(x) for x in lst])

def truth(lst):     # 一巡があるか（各頂点から自分に戻れるか）
    n = len(lst)
    for s in range(1, n + 1):
        seen, st = set(), list(lst[s - 1])
        while st:
            v = st.pop()
            if v == s: return True
            if v in seen: continue
            seen.add(v); st.extend(lst[v - 1])
    return False

def setter(val):
    def f(state, u): state[u] = val
    return f
A = {"≠0": lambda s, v: s[v] != 0, "=2": lambda s, v: s[v] == 2, "=1": lambda s, v: s[v] == 1}
OPTIONS = {"ア": ("≠0", 1), "イ": ("≠0", 2), "ウ": ("=2", 1), "エ": ("=2", 2), "オ": ("=1", 1), "カ": ("=1", 2)}
EX = [([[2, 3], [4], [4], []], False), ([[2], [3, 4], [], [5], [2], [1]], True)]
# 全探索：頂点3つまで、各頂点の先修科目は他の頂点の部分集合（自分自身も含めて試す）
graphs = []
for n in range(1, 4):
    subsets = [list(c) for k in range(0, n + 1) for c in itertools.combinations(range(1, n + 1), k)]
    for combo in itertools.product(subsets, repeat=n):
        graphs.append([list(x) for x in combo])

correct, notes = [], {}
for mark, (an, bv) in OPTIONS.items():
    try:
        ex = [has_loop(mk(g), A[an], setter(bv)) for g, _ in EX]
        bad = None
        for g in graphs:
            try:
                r = has_loop(mk(g), A[an], setter(bv))
            except Endless:
                r = "終わらない"
            if r != truth(g): bad = (g, r); break
        ok = bad is None and ex == [e for _, e in EX]
        notes[mark] = f"a=state[v]{an}, b=state[u]←{bv}: 例の結果 {ex}（正しくは [False, True]）、全探索で正しい={bad is None}" + (f"（反例 pre={bad[0]} の結果 {bad[1]}）" if bad else "")
    except Exception as e:
        ok = False; notes[mark] = f"実行時エラー {e!r}"
    if ok: correct.append(mark)
report(correct, notes)
