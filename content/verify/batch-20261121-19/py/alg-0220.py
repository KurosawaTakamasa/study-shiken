# alg-0220：ちょうどの金額になる買い方の数え上げ。空欄 a（i の上限）と b（数える条件）を当てはめ、
# 総当たり（三重ループ）の正しい数と比べ、countWays(600) が c と一致する行を選ぶ。
from pseudo import div, mod, report

p, q, r = 120, 80, 50

def count_ways(total, a, b):
    cnt = 0
    for i in range(0, a(total) + 1):
        for j in range(0, div(total - p * i, q) + 1):
            rest = total - p * i - q * j
            if b(rest):
                cnt += 1
    return cnt

def brute(total):
    # 確かめ用：各個数を 0〜total まで総当たり
    return sum(1 for i in range(total // p + 1) for j in range(total // q + 1) for k in range(total // r + 1)
               if p * i + q * j + r * k == total)

A_M1 = lambda t: div(t, p) - 1
A_Q = lambda t: div(t, p)
B_MOD = lambda rest: mod(rest, r) == 0
B_GE = lambda rest: rest >= 0
OPTIONS = {
    "ア": (A_M1, B_MOD, 6),
    "イ": (A_M1, B_GE, 26),
    "ウ": (A_Q, B_GE, 27),
    "エ": (A_Q, B_MOD, 2),
    "オ": (A_Q, B_MOD, 7),
}
TESTS = [0, 50, 120, 200, 240, 600, 360, 1000]
print("総当たり", {t: brute(t) for t in TESTS})

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        v600 = count_ways(600, a, b)
        v200 = count_ways(200, a, b)
        all_ok = all(count_ways(t, a, b) == brute(t) for t in TESTS)
        ok = all_ok and v600 == c and v200 == 2
        notes[mark] = f"countWays(600)={v600}（選択肢 c={c}）、countWays(200)={v200}、総当たりと全一致={all_ok}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
