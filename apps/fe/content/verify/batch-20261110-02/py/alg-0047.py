# alg-0047：文字列から数字を取り出して整数にする
from pseudo import report

def extractNumber(s):
    total = 0
    for i in range(1, len(s) + 1):
        c = s[i - 1]
        if c.isdigit():
            total = total * 10 + int(c)
    return total

assert extractNumber("a1") == 1 and extractNumber("12b3") == 123
res = extractNumber("x7y08z5")
OPTIONS = {"ア": 20, "イ": 785, "ウ": 5807, "エ": 7085}
correct, notes = [], {}
for m, v in OPTIONS.items():
    notes[m] = f"{v}（実行結果 {res}）"
    if v == res:
        correct.append(m)
report(correct, notes)
