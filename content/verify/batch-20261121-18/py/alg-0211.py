# alg-0211：lightTime を書き直して実行する
from pseudo import Array, report

def lightTime(press, endTime):
    on, total, prev = False, 0, 0
    for i in range(1, press.length + 1):
        if on == True:
            total += press[i] - prev
        on = not on
        prev = press[i]
    if on == True:
        total += endTime - prev
    return (on, total)

out = lightTime(Array([3, 7, 10, 18, 25]), 30)
print("出力", out)
# 境界：押さない→消灯0分、1回押す→点灯 endTime-press
assert lightTime(Array([]), 30) == (False, 0)
assert lightTime(Array([5]), 30) == (True, 25)
# 手計算：点灯 3〜7(4)、10〜18(8)、25〜30(5) → 17、5回押したので点灯
assert out == (True, 17)

OPTIONS = {"ア": (False, 13), "イ": (False, 17), "ウ": (True, 12), "エ": (True, 17), "オ": (True, 13)}
correct = [k for k, v in OPTIONS.items() if v == out]
notes = {k: f"{v} は出力 {out} と{'一致' if v == out else '不一致'}" for k, v in OPTIONS.items()}
report(correct, notes)
