# alg-0239：石取りゲームの再帰
from pseudo import Array, report

moves = Array([1, 3, 4])

def make_win(neg):
    memo = {}
    def win(n):
        if n in memo: return memo[n]
        r = False
        for k in range(1, moves.length + 1):
            if moves[k] <= n:
                v = win(n - moves[k])
                if (not v) if neg else v:
                    r = True; break
        memo[n] = r
        return r
    return win

# 自分で書いた素直なゲーム木の全探索（記憶なし）
def model(n):
    if n == 0: return False
    return any(not model(n - m) for m in (1, 3, 4) if m <= n)

OPTIONS = {
    "ア": (False, list(range(1, 11))),
    "イ": (False, []),
    "ウ": (True, [2, 7, 9]),
    "エ": (True, [2, 4, 5, 6, 7, 9]),
    "オ": (True, [1, 3, 8, 10]),
}
correct, notes = [], {}
expected = [n for n in range(1, 11) if not model(n)]
for mark, (neg, b) in OPTIONS.items():
    try:
        win = make_win(neg)
        got = [n for n in range(1, 11) if not win(n)]
        consistent = all(win(n) == model(n) for n in range(0, 16))
        ok = got == b and consistent
        notes[mark] = f"false の n {got}（b は {b}）、ゲーム木の全探索と一致 {consistent}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
print("全探索で false の n:", expected)
report(correct, notes)
