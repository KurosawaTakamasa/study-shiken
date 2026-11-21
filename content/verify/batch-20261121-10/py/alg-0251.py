# alg-0251：直前 T 秒間の受付件数の上限（キュー）
from pseudo import Array, report

def count_rejected(times_list, T, L, a):
    times = Array(times_list)
    q = Array([])
    rejected = 0
    for i in range(1, times.length + 1):
        now = times[i]
        while q.length > 0 and a(q[1], now, T):
            q.remove_first()
        if q.length < L:
            q.append(now)
        else:
            rejected += 1
    return rejected

def spec(times, T, L):  # 問題文の定義どおり：now−T < t ≦ now の受付済み件数が L 未満なら受付
    acc, rej = [], 0
    for now in times:
        cnt = sum(1 for t in acc if now - T < t <= now)
        if cnt < L:
            acc.append(now)
        else:
            rej += 1
    return rej

A_LT = lambda q1, now, T: q1 < now - T
A_LE = lambda q1, now, T: q1 <= now - T
OPTIONS = {"ア": (A_LT, 4), "イ": (A_LT, 3), "ウ": (A_LE, 3), "エ": (A_LE, 5), "オ": (A_LE, 2)}
EX = ([6, 11, 18, 19, 20, 22, 23, 27, 28], 10, 3)
EXTRA = [([1, 2, 3, 11, 12], 10, 3), ([1, 11, 21], 10, 1), ([5], 3, 1), ([1, 2, 3, 4, 5, 6], 3, 2), ([0, 10, 20, 30], 10, 1)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = count_rejected(*EX, a)
    extra_ok = all(count_rejected(*c, a) == spec(*c) for c in EXTRA)
    ok = got == spec(*EX) and extra_ok and got == b
    notes[mark] = f"例の戻り値 {got}（定義どおり {spec(*EX)}）／b の記述 {b}／境界ケースで定義と一致: {extra_ok}"
    if ok:
        correct.append(mark)
report(correct, notes)
