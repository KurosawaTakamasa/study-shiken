# alg-0229：たまる水の量（leftMax・rightMax を先に求める）
from pseudo import Array, report


def trap(h, a_desc, b_min):
    n = h.length
    leftMax = Array.of_length(n, 0)
    rightMax = Array.of_length(n, 0)
    total = 0
    leftMax[1] = h[1]
    for i in range(2, n + 1):
        leftMax[i] = max(leftMax[i - 1], h[i])
    rightMax[n] = h[n]
    rng = range(n - 1, 0, -1) if a_desc else range(1, n)   # a の2通り
    for i in rng:
        rightMax[i] = max(rightMax[i + 1], h[i])
    for i in range(1, n + 1):
        f = min if b_min else max
        total += f(leftMax[i], rightMax[i]) - h[i]
    return total


def brute(h):   # 定義どおり（区画ごとに左右の最大を毎回数える）
    L = h.to_list()
    return sum(min(max(L[:i + 1]), max(L[i:])) - L[i] for i in range(len(L)))


TESTS = [[3, 0, 1, 2], [2, 0, 4, 1, 0, 3, 1, 2], [5], [0, 0], [1, 2, 3], [3, 2, 1], [2, 2, 2], [0, 5, 0, 5, 0]]
OPTIONS = {
    "ア": (True, False, 19),
    "イ": (True, True, 4),
    "ウ": (True, True, 8),
    "エ": (True, True, 12),
    "オ": (False, True, 8),
}
correct, notes = [], {}
for mark, (a_desc, b_min, c) in OPTIONS.items():
    try:
        res = [trap(Array(t), a_desc, b_min) for t in TESTS]
        exp = [brute(Array(t)) for t in TESTS]
        val = trap(Array([2, 0, 4, 1, 0, 3, 1, 2]), a_desc, b_min)
        ok = res == exp and val == c
        notes[mark] = f"各テスト {res}（正しい値 {exp}）、問題の入力の戻り値 {val}（選択肢 c={c}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
