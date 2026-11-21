# alg-0204：温度の監視。stops と lastPos。
from pseudo import Array, report

def monitor(temp, limit):
    run = 0; stops = 0; last = 0; stopped = False
    for i in range(1, temp.length + 1):
        if stopped:
            if temp[i] == -1:
                stopped = False; run = 0
        elif temp[i] > limit:
            run += 1
            if run == 3:
                stopped = True; stops += 1; last = i
        else:
            run = 0
    return stops, last

res = monitor(Array([85, 79, 82, 83, 84, 86, 87, 88, -1, 81, 82, 83, -1, 84, 75, 85, 86]), 80)
print(res, monitor(Array([81]), 80), monitor(Array([81, 81, 81, 81, 81, 81]), 80))
OPTIONS = {"ア": (1, 5), "イ": (3, 12), "ウ": (3, 17), "エ": (2, 12)}
correct, notes = [], {}
for mk, v in OPTIONS.items():
    ok = v == res
    notes[mk] = f"選択肢 {v} / 実行結果 {res}"
    if ok:
        correct.append(mk)
report(correct, notes)
