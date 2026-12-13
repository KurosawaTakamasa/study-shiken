# alg-0281 二つの信号機がともに青の秒数：countBoth(80, 200) を実行。別の方法（区間で直接数える）でも確かめる
from pseudo import mod, report

def color(t, start):
    r = mod(t + 60 - start, 60)
    if r < 25: return "青"
    elif r < 30: return "黄"
    return "赤"

def countBoth(frm, to):
    return sum(1 for t in range(frm, to + 1) if color(t, 0) == "青" and color(t, 15) == "青")

def alt(frm, to):   # A は t mod 60 が 0〜24、B は (t−15) mod 60 が 0〜24 すなわち t mod 60 が 15〜39
    return sum(1 for t in range(frm, to + 1) if (t % 60) < 25 and 15 <= (t % 60) < 40)

out = countBoth(80, 200)
assert out == alt(80, 200)
OPTIONS = {"ア": 15, "イ": 16, "ウ": 20, "エ": 21, "オ": 30}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    notes[mark] = f"実行結果 {out}、選択肢 {v}"
    if v == out: correct.append(mark)
report(correct, notes)
