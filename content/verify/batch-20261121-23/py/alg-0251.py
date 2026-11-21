# alg-0251：直前 T 秒間の受付件数の上限
from pseudo import Array, report

def count_rejected(times, T, L, a):
    q = Array([])
    rejected = 0
    for i in range(1, times.length + 1):
        now = times[i]
        while q.length > 0 and a(q, now, T):
            q.remove_first()
        if q.length < L:
            q.append(now)
        else:
            rejected += 1
    return rejected

def brute(times, T, L):   # 定義どおり：now-T < 受付時刻 <= now の件数
    acc, rej = [], 0
    for now in times:
        if sum(1 for x in acc if now - T < x <= now) < L:
            acc.append(now)
        else:
            rej += 1
    return rej

A_LT = lambda q, now, T: q[1] < now - T
A_LE = lambda q, now, T: q[1] <= now - T
OPTIONS = {"ア": (A_LT, 3), "イ": (A_LT, 4), "ウ": (A_LE, 2), "エ": (A_LE, 3), "オ": (A_LE, 5)}
EX = [6, 11, 18, 19, 20, 22, 23, 27, 28]
import random
random.seed(1)
CASES = [(EX, 10, 3), ([5], 1, 1), ([1, 2, 3], 1, 1), ([1, 11, 21], 10, 1)]
for _ in range(300):
    ts = sorted(random.sample(range(1, 60), random.randint(1, 15)))
    CASES.append((ts, random.randint(1, 12), random.randint(1, 4)))
print("定義どおりの例の答え", brute(EX, 10, 3))

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = count_rejected(Array(EX), 10, 3, a)
    bad = [c for c in CASES if count_rejected(Array(c[0]), c[1], c[2], a) != brute(*c)]
    ok = not bad and got == b
    notes[mark] = f"例の戻り値 {got}（記述 b={b}）、定義との不一致 {len(bad)} 件"
    if ok:
        correct.append(mark)
report(correct, notes)
