# alg-0282 時差のある到着時刻：arrival を実行。問題文の例（1:30, 120, −5 → −1,22,30）も確かめる
from pseudo import div, mod, report

def arrival(depH, depM, flight, diff):
    total = depH * 60 + depM + flight + diff * 60
    day = 0
    while total >= 1440:
        total -= 1440; day += 1
    while total < 0:
        total += 1440; day -= 1
    return (day, div(total, 60), mod(total, 60))

assert arrival(1, 30, 120, -5) == (-1, 22, 30)
out = arrival(23, 45, 640, -8)
OPTIONS = {"ア": (0, 2, 25), "イ": (1, 1, 25), "ウ": (1, 2, 25), "エ": (1, 10, 25), "オ": (1, 18, 25)}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    notes[mark] = f"実行結果 {out}、選択肢 {v}"
    if v == out: correct.append(mark)
report(correct, notes)
