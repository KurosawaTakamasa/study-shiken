# alg-0229：たまる水の量。a（rightMax を作る繰返し）・b（各区画の水の量）を入れて実行し，c と比べる。
from pseudo import Array, report


def trap(hl, a_down, b_min):
    h = Array(hl)
    n = h.length
    leftMax = Array.of_length(n, 0)
    rightMax = Array.of_length(n, 0)
    total = 0
    leftMax[1] = h[1]
    for i in range(2, n + 1):
        leftMax[i] = max(leftMax[i - 1], h[i])
    rightMax[n] = h[n]
    rng = range(n - 1, 0, -1) if a_down else range(1, n - 1 + 1)
    for i in rng:
        rightMax[i] = max(rightMax[i + 1], h[i])   # 増やす向きだと rightMax[i + 1] がまだ 0 のまま読まれる
    for i in range(1, n + 1):
        total = total + ((min if b_min else max)(leftMax[i], rightMax[i]) - h[i])
    return total


def brute(hl):                           # 定義どおり（左側の最大と右側の最大の小さい方 − 高さ）を直接計算
    n = len(hl)
    return sum(min(max(hl[:i + 1]), max(hl[i:])) - hl[i] for i in range(n))


DOWN, UP = True, False
OPTIONS = {
    "ア": (DOWN, True, 8),
    "イ": (DOWN, True, 4),
    "ウ": (DOWN, False, 19),
    "エ": (UP, True, 8),
    "オ": (DOWN, True, 12),
}
TESTS = [[3, 0, 1, 2], [2, 0, 4, 1, 0, 3, 1, 2], [5], [1, 2], [0, 0, 0], [4, 1, 1, 4], [1, 2, 3, 2, 1]]
MAIN = [2, 0, 4, 1, 0, 3, 1, 2]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        fits = all(trap(t, a, b) == brute(t) for t in TESTS)
        got = trap(MAIN, a, b)
        ok = fits and got == c and got == brute(MAIN)
        notes[mark] = f"例 {{3,0,1,2}} → {trap([3,0,1,2], a, b)}（正しくは 3），全テストで定義どおり {fits}，本問の入力 → {got}（定義どおり {brute(MAIN)}），選択肢 c {c}：{'一致' if ok else '不一致'}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
