# alg-0204：monitor を実行して stops と lastPos を求める
from pseudo import Array, report

def monitor(temp, limit):
    run = 0; stops = 0; lastPos = 0; stopped = False
    for i in range(1, temp.length + 1):
        if stopped:
            if temp[i] == -1:
                stopped = False; run = 0
        elif temp[i] > limit:
            run += 1
            if run == 3:
                stopped = True; stops += 1; lastPos = i
        else:
            run = 0
    return stops, lastPos

got = monitor(Array([85, 79, 82, 83, 84, 86, 87, 88, -1, 81, 82, 83, -1, 84, 75, 85, 86]), 80)
print("境界：", monitor(Array([81, 81]), 80), monitor(Array([81, 81, 81, 81, 81, 81]), 80))
OPTIONS = {"ア": (1, 5), "イ": (2, 12), "ウ": (3, 12), "エ": (3, 17)}
correct, notes = [], {}
for mark, opt in OPTIONS.items():
    ok = opt == got
    notes[mark] = f"選択肢 {opt}／実行結果 {got}" + ("（一致）" if ok else "（不一致）")
    if ok: correct.append(mark)
report(correct, notes)
