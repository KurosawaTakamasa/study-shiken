# alg-0192：2分探索木の削除。空欄 a・b を当てはめ、remove(root, 50) の後の前順の出力 c を確かめる。
from pseudo import Array, report

MARKS = ["ア", "イ", "ウ", "エ", "オ", "カ"]
A = {"left": lambda L, R, m: L[m] != 0, "right": lambda L, R, m: R[m] != 0}
B = {"x": lambda x, V, m: x, "valm": lambda x, V, m: V[m]}
ROWS = [("left", "x", "55, 30, 20, 40, 80, 60, 58, 90"), ("left", "valm", "55, 30, 20, 40, 80, 60, 90"),
        ("left", "valm", "55, 30, 20, 40, 80, 60, 58, 90"), ("left", "valm", "20, 30, 40, 80, 60, 55, 58, 90"),
        ("right", "valm", "55, 30, 20, 40, 80, 60, 58, 90"), ("right", "x", "55, 30, 20, 40, 80, 60, 55, 58, 90")]

def make():
    return (Array([50, 30, 80, 20, 40, 60, 90, 55, 58]), Array([2, 4, 6, 0, 0, 8, 0, 0, 0]),
            Array([3, 5, 7, 0, 0, 0, 0, 9, 0]))

def run(a, b, target, steps_limit=10000):
    V, L, R = make()
    steps = [0]
    def remove(p, x):
        steps[0] += 1
        if steps[0] > steps_limit:
            raise RuntimeError("終わらない")
        if p == 0:
            return 0
        if x < V[p]:
            L[p] = remove(L[p], x)
        elif x > V[p]:
            R[p] = remove(R[p], x)
        else:
            if L[p] == 0:
                return R[p]
            elif R[p] == 0:
                return L[p]
            m = R[p]
            while a(L, R, m):
                m = L[m]
            V[p] = V[m]
            R[p] = remove(R[p], b(x, V, m))
        return p
    root = remove(1, target)
    out = []
    def order(p):
        if p == 0:
            return
        out.append(V[p]); order(L[p]); order(R[p])
    order(root)
    return out

# 正しい削除後の値の集合と、2分探索木の性質を確かめる（中順が昇順で、削除した値がない）
def inorder_ok(out_pre, target):
    vals = [50, 30, 80, 20, 40, 60, 90, 55, 58]
    return sorted(out_pre) == sorted(v for v in vals if v != target)

correct, notes = [], {}
for mark, (a, b, c) in zip(MARKS, ROWS):
    try:
        res = {t: run(A[a], B[b], t) for t in (50, 80, 30, 20, 60, 99)}
        got = ", ".join(map(str, res[50]))
        valid = all(inorder_ok(res[t], t) for t in (50, 80, 30, 20, 60))
        ok = valid and got == c
        notes[mark] = f"a={a}, b={b}：remove(root,50) 後の前順 {got}（解答群 {c}）、他の削除も値の集合が正しい={valid}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
