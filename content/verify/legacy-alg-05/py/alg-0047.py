"""
alg-0047：文字列から数字を取り出して整数にする

extractNumber(s) は s の数字だけを先頭から順に並べた整数を返す（total ← total × 10 + int(c)）。
extractNumber("x7y08z5") の戻り値を実行して求め，解答群と比べる。
境界として，数字がない文字列・先頭が 0 の文字列・1 文字の文字列も試す。
"""
from pseudo import Array, report


def isDigit(c):
    return "0" <= c <= "9"


def to_int(c):
    """関数 int：数字1文字を整数に変換する"""
    return ord(c) - ord("0")


def extractNumber(s):
    s = Array(list(s))                       # レビューで追加：文字を1から数える Array に入れる
    total = 0                                # 整数型: total ← 0
    for i in range(1, s.length + 1):           # for (i を 1 から sの文字数 まで 1 ずつ増やす)
        c = s[i]                             #   c ← s の i 文字目の文字
        if isDigit(c):                       #   if (isDigit(c))
            total = total * 10 + to_int(c)   #     total ← total × 10 + int(c)
    return total                             # return total


got = extractNumber("x7y08z5")
print("x7y08z5 →", got)
for s in ["", "abc", "0", "007", "a1b2c3", "9"]:
    print(repr(s), "→", extractNumber(s))

OPTIONS = {"ア": 20, "イ": 785, "ウ": 5807, "エ": 7085}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    if v == got:
        correct.append(mark)
        notes[mark] = f"{v}：実行結果と一致（数字 7,0,8,5 を順に並べた 7085）"
    else:
        notes[mark] = f"{v}：実行結果 {got} と違う"
notes["ア"] += "（各数字の和 7+0+8+5=20 と取り違えた値）"
notes["イ"] += "（0 を読み飛ばした値）"
notes["ウ"] += "（逆順に並べた値）"
report(correct, notes)
