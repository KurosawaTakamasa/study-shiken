# alg-0047（文字列から数字を取り出して整数にする）のトレース表を作る確かめのプログラム。
# extractNumber("x7y08z5") を動かし、繰返しの1回ごとに i・c・isDigit(c)・total を
# 1行の JSON の配列で print する。最後に、正解の選択肢を report() で確かめる（前の修正で作った確かめを残す）。
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import report


def extractNumber(s: str) -> int:
    total = 0
    for i in range(1, len(s) + 1):
        c = s[i - 1]  # s の i 文字目（Python の文字列は0からなので1引く）
        if c.isdigit():
            total = total * 10 + int(c)
        print(json.dumps([str(i), c, "true" if c.isdigit() else "false", str(total)], ensure_ascii=False))
    return total


v = extractNumber("x7y08z5")
digits = [c for c in "x7y08z5" if c.isdigit()]
assert len(digits) >= 1 and digits[0] != "0"  # 問題文の前提を満たす
ch = {"ア": 20, "イ": 785, "ウ": 5807, "エ": 7085}
report([k for k, x in ch.items() if x == v], {"戻り値": v})
