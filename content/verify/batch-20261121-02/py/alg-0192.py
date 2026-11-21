# alg-0192：2分探索木から節を削除する remove。a（最小の節を探す条件）・b（右の部分木から消す値）・c（前順の出力）
from pseudo import Array, report

def run(a, b, x_del):
    val = Array([50, 30, 80, 20, 40, 60, 90, 55, 58])
    left = Array([2, 4, 6, 0, 0, 8, 0, 0, 0])
    right = Array([3, 5, 7, 0, 0, 0, 0, 9, 0])
    def remove(p, x):
        if p == 0:
            return 0
        if x < val[p]:
            left[p] = remove(left[p], x)
        elif x > val[p]:
            right[p] = remove(right[p], x)
        else:
            if left[p] == 0:
                return right[p]
            elif right[p] == 0:
                return left[p]
            m = right[p]
            g = 0
            while a(m, left, right):
                m = left[m]
                g += 1
                if g > 100: raise RuntimeError("終わらない")
            val[p] = val[m]
            right[p] = remove(right[p], b(m, x, val))
        return p
    out = []
    def order(p):
        if p == 0: return
        out.append(val[p]); order(left[p]); order(right[p])
    root = remove(1, x_del)
    order(root)
    ino = []
    def inorder(p):
        if p == 0: return
        inorder(left[p]); ino.append(val[p]); inorder(right[p])
    inorder(root)
    run.inorder = ino   # 中順の並び（2分探索木なら昇順になる）
    return out

ORIG = [50, 30, 80, 20, 40, 60, 90, 55, 58]
def spec_ok(out, x):
    # 削除後：x 以外の値がちょうど1回ずつあり，中順に並べると昇順（2分探索木の性質が保たれている）
    return run.inorder == sorted(v for v in ORIG if v != x)

AL = lambda m, l, r: l[m] != 0
AR = lambda m, l, r: r[m] != 0
BV = lambda m, x, val: val[m]
BX = lambda m, x, val: x
OPTIONS = {
    "ア": (AL, BV, [55, 30, 20, 40, 80, 60, 90]),
    "イ": (AL, BX, [55, 30, 20, 40, 80, 60, 58, 90]),
    "ウ": (AR, BV, [55, 30, 20, 40, 80, 60, 58, 90]),
    "エ": (AL, BV, [55, 30, 20, 40, 80, 60, 58, 90]),
    "オ": (AL, BV, [20, 30, 40, 80, 60, 55, 58, 90]),
    "カ": (AR, BX, [55, 30, 20, 40, 80, 60, 55, 58, 90]),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        out = run(a, b, 50)
        others = {x: spec_ok(run(a, b, x), x) for x in ORIG}   # どの節を消しても正しく消えるか
        ok = all(others.values()) and out == c
        notes[mark] = f"remove(root,50) 後の前順 {out}，全ての値の削除が正しい={all(others.values())}，c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
