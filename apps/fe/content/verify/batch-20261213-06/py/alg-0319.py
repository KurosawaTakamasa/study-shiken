# alg-0319：下限・上限を渡して2分探索木かどうかを調べる isBst と呼出し回数
# 空欄 a・b に各選択肢を入れて実行し、
#  (1) ランダムな2分木で、定義どおりの判定（中間順の走査が狭義の昇順か）と一致するか
#  (2) 図1・表1の木で isBst(1, 0, 100) の呼出し回数が選択肢の c と一致するか
# を確かめる。
import random
from pseudo import Array, report

# 表1 をそのまま書き写す
VAL = [50, 30, 70, 20, 40, 60, 80, 45]
LEFT = [2, 4, 6, 0, 0, 8, 0, 0]
RIGHT = [3, 5, 7, 0, 0, 0, 0, 0]


def run(valL, leftL, rightL, root, a, b):
    val, left, right = Array(valL), Array(leftL), Array(rightL)
    calls = [0]

    def isBst(p, lo, hi):
        calls[0] += 1
        if p == 0:
            return True
        if val[p] <= lo or val[p] >= hi:
            return False
        if not isBst(left[p], *a(val, p, lo, hi)):
            return False
        return isBst(right[p], *b(val, p, lo, hi))

    return isBst(root, 0, 100), calls[0]


def truth(valL, leftL, rightL, root):
    """定義どおり：各節について，左部分木の全値 < 節の値 < 右部分木の全値"""
    def vals(p):
        if p == 0:
            return []
        return vals(leftL[p - 1]) + [valL[p - 1]] + vals(rightL[p - 1])

    def ok(p):
        if p == 0:
            return True
        v = valL[p - 1]
        if any(x >= v for x in vals(leftL[p - 1])) or any(x <= v for x in vals(rightL[p - 1])):
            return False
        return ok(leftL[p - 1]) and ok(rightL[p - 1])

    return ok(root)


def random_tree(rnd):
    m = rnd.randint(1, 9)
    vals = rnd.sample(range(1, 100), m)
    left, right = [0] * m, [0] * m
    for k in range(2, m + 1):  # 節 k を，まだ空いている子の場所にランダムにつなぐ
        while True:
            par = rnd.randint(1, k - 1)
            side = rnd.choice("LR")
            arr = left if side == "L" else right
            if arr[par - 1] == 0:
                arr[par - 1] = k
                break
    # 半分は2分探索木になるように値を並べ直す（中間順に昇順の値を割り当てる）
    if rnd.random() < 0.5:
        order = []

        def ino(p):
            if p:
                ino(left[p - 1]); order.append(p); ino(right[p - 1])
        ino(1)
        sv = sorted(vals)
        for idx, p in enumerate(order):
            vals[p - 1] = sv[idx]
    return vals, left, right


OPTIONS = {
    "ア": (lambda val, p, lo, hi: (0, val[p]), lambda val, p, lo, hi: (val[p], 100), 17),
    "イ": (lambda val, p, lo, hi: (lo, val[p]), lambda val, p, lo, hi: (val[p], hi), 11),
    "ウ": (lambda val, p, lo, hi: (lo, val[p]), lambda val, p, lo, hi: (val[p], hi), 15),
    "エ": (lambda val, p, lo, hi: (lo, val[p]), lambda val, p, lo, hi: (val[p], hi), 17),
    "オ": (lambda val, p, lo, hi: (val[p], hi), lambda val, p, lo, hi: (lo, val[p]), 2),
}

rnd = random.Random(0)
tests = [random_tree(rnd) for _ in range(2000)]
print("図1の木は定義上2分探索木か：", truth(VAL, LEFT, RIGHT, 1))

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        mism = None
        for vl, lf, rt in tests:
            got, _ = run(vl, lf, rt, 1, a, b)
            if got != truth(vl, lf, rt, 1):
                mism = f"val={vl}, left={lf}, right={rt} で {got}"
                break
        res, cnt = run(VAL, LEFT, RIGHT, 1, a, b)
        ok = mism is None and cnt == c
        notes[mark] = f"ランダムな木との比較：{'すべて一致' if mism is None else '不一致 ' + mism}／図1 の戻り値 {res}，呼出し回数 {cnt}，選択肢の c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
