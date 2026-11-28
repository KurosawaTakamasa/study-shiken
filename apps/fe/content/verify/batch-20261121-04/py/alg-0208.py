# alg-0208：先修科目の指定の一巡を深さ優先探索で検出する。
import itertools, random
from pseudo import Array, report

def has_loop(pre_lists, a, b):
    pre = Array([Array(x) for x in pre_lists])
    state = Array([0] * pre.length)
    def visit(u):
        state[u] = 1
        for i in range(1, pre[u].length + 1):
            v = pre[u][i]
            if a(state[v]):
                return True
            if state[v] == 0:
                if visit(v):
                    return True
        state[u] = b
        return False
    for u in range(1, pre.length + 1):
        if state[u] == 0:
            if visit(u):
                return True
    return False

def truth(pre_lists):  # 一巡があるか（各頂点から到達可能性で判定）
    n = len(pre_lists)
    for s in range(1, n + 1):
        seen = set(); st = list(pre_lists[s - 1])
        while st:
            v = st.pop()
            if v == s:
                return True
            if v not in seen:
                seen.add(v); st.extend(pre_lists[v - 1])
    return False

EXAMPLES = [([[2, 3], [4], [4], []], False), ([[2], [3, 4], [], [5], [2], [1]], True)]
random.seed(1)
RAND = []
for _ in range(400):
    n = random.randint(1, 6)
    RAND.append([random.sample(range(1, n + 1), random.randint(0, min(3, n))) for _ in range(n)])
RAND += [[[1]], [[]], [[2], [3], [1]], [[2, 3], [3], []], [[], [1], [1, 2]]]

A = {"!=0": lambda s: s != 0, "==1": lambda s: s == 1, "==2": lambda s: s == 2}
OPTIONS = {"ア": ("!=0", 1), "イ": ("!=0", 2), "ウ": ("==1", 1), "エ": ("==1", 2), "オ": ("==2", 1), "カ": ("==2", 2)}
correct, notes = [], {}
for mk, (an, b) in OPTIONS.items():
    try:
        ex = [has_loop(p, A[an], b) for p, _ in EXAMPLES]
        bad = [p for p in RAND if has_loop(p, A[an], b) != truth(p)]
        ok = ex == [e for _, e in EXAMPLES] and not bad
        notes[mk] = f"a={an}, b: state[u]←{b} 例の結果={ex}（期待 [False, True]） ランダム{len(RAND)}件の不一致={len(bad)}" + (f" 例 {bad[0]}" if bad else "")
    except Exception as e:
        ok, notes[mk] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mk)
report(correct, notes)
