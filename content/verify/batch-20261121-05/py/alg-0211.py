# alg-0211：lightTime を書き直して実行し、出力を選択肢と比べる
from pseudo import Array, report


def lightTime(press, endTime):
    on, total, prev = False, 0, 0
    for i in range(1, press.length + 1):
        if on == True:
            total = total + (press[i] - prev)
        on = not on
        prev = press[i]
    if on == True:
        total = total + (endTime - prev)
    return (on, total)


# 境界：押されない → (false, 0)、1回だけ → (true, endTime − press[1])
assert lightTime(Array([]), 10) == (False, 0)
assert lightTime(Array([4]), 10) == (True, 6)
assert lightTime(Array([4, 6]), 10) == (False, 2)

out = lightTime(Array([3, 7, 10, 18, 25]), 30)
OPTIONS = {"ア": (False, 13), "イ": (False, 17), "ウ": (True, 17), "エ": (True, 12), "オ": (True, 13)}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = out == exp
    notes[mark] = f"出力 {out} / 選択肢 {exp}" + ("（一致）" if ok else "（不一致）")
    if ok:
        correct.append(mark)
report(correct, notes)
