# alg-0317：二つの整列済み配列を合わせたときの k 番目に小さい値
# 空欄 a・b に各選択肢を入れて kth を実行し、
#  (1) ランダムな入力で sorted(x+y)[k-1] と一致するか（実行時エラーも誤り）
#  (2) 問題文の例 kth({15,26}, {2,5,...,35}, 11) の戻り値が選択肢の c と一致するか
# の両方を満たすものを正解とする。
import random
from pseudo import Array, div, report


def kth(x, y, k, a, b):
    i = 0
    j = 0
    nx = x.length
    ny = y.length
    loops = 0
    while True:
        loops += 1
        if loops > 10000:
            raise RuntimeError("繰返しが終わらない")
        if i == nx:
            return y[j + k]
        if j == ny:
            return x[i + k]
        if k == 1:
            return min(x[i + 1], y[j + 1])
        h = div(k, 2)
        dx = min(h, nx - i)
        dy = min(h, ny - j)
        if a(x, y, i, j, dx, dy):
            i = i + dx
            d = dx
        else:
            j = j + dy
            d = dy
        k = k - b(h, d)


A1 = lambda x, y, i, j, dx, dy: x[dx] <= y[dy]
A2 = lambda x, y, i, j, dx, dy: x[i + dx] <= y[j + dy]
B_H = lambda h, d: h
B_D = lambda h, d: d

OPTIONS = {
    "ア": (A1, B_H, 15),
    "イ": (A1, B_D, 15),
    "ウ": (A2, B_H, 28),
    "エ": (A2, B_D, 28),
    "オ": (A2, B_D, 31),
}

X = [15, 26]
Y = [2, 5, 9, 13, 17, 20, 24, 28, 31, 35]
print("合わせて並べた11番目：", sorted(X + Y)[10])

rnd = random.Random(0)
tests = []
for _ in range(3000):
    vals = rnd.sample(range(1, 200), rnd.randint(2, 16))
    cut = rnd.randint(1, len(vals) - 1)
    xs, ys = sorted(vals[:cut]), sorted(vals[cut:])
    tests.append((xs, ys, rnd.randint(1, len(vals))))
# 境界：要素数1どうし、k=1、k=最大
tests += [([1], [2], 1), ([1], [2], 2), ([5], [1, 2, 3, 4], 5), ([1, 2, 3, 4], [5], 5), ([1, 2, 3, 4], [5], 4)]

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    mism = None
    for xs, ys, k in tests:
        exp = sorted(xs + ys)[k - 1]
        try:
            got = kth(Array(xs), Array(ys), k, a, b)
        except Exception as e:
            got = f"エラー({e})"
        if got != exp:
            mism = f"x={xs}, y={ys}, k={k} で {got}（正しくは {exp}）"
            break
    try:
        ex = kth(Array(X), Array(Y), 11, a, b)
    except Exception as e:
        ex = f"エラー({e})"
    ok = mism is None and ex == c
    notes[mark] = f"ランダム検査：{'すべて一致' if mism is None else '不一致 ' + mism}／例の戻り値 {ex}，選択肢の c={c}"
    if ok:
        correct.append(mark)
report(correct, notes)
