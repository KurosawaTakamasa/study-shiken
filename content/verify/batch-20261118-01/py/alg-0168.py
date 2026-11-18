# alg-0168：整数からローマ数字への変換。空欄 a に各条件を入れて toRoman を実行し、
# 1〜3999 の全ての数で、独立に書いた正しい変換と比べる。b は toRoman(2649) の戻り値と比べる。
from pseudo import Array, report

def to_roman(n, a):
    val = Array([1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1])
    sym = Array(["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"])
    r = ""
    for i in range(1, val.length + 1):
        guard = 0
        while a(n, val, i):
            r = r + sym[i]
            n = n - val[i]
            guard += 1
            if guard > 100: raise RuntimeError("終わらない")
    return r

def reference(n):
    # 位ごとの対応表で作る（プログラムとは別の方法）
    th = ["", "M", "MM", "MMM"]
    hu = ["", "C", "CC", "CCC", "CD", "D", "DC", "DCC", "DCCC", "CM"]
    te = ["", "X", "XX", "XXX", "XL", "L", "LX", "LXX", "LXXX", "XC"]
    on = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"]
    return th[n // 1000] + hu[n // 100 % 10] + te[n // 10 % 10] + on[n % 10]

assert reference(14) == "XIV" and reference(2026) == "MMXXVI"   # 問題文の例
A = {"≧": lambda n, val, i: n >= val[i], ">": lambda n, val, i: n > val[i]}
OPTIONS = {"ア": ("≧", "MMDCXLIX"), "イ": ("≧", "MMDCXXXXVIIII"), "ウ": (">", "MMDCXLVIII"), "エ": (">", "MMDCXLIX")}

correct, notes = [], {}
for mark, (ak, b) in OPTIONS.items():
    wrong = [n for n in range(1, 4000) if to_roman(n, A[ak]) != reference(n)]
    got = to_roman(2649, A[ak])
    ok = not wrong and got == b
    if ok: correct.append(mark)
    notes[mark] = (f"a=n {ak} val[i]：toRoman(2649)={got}（b={b}）。"
                   + ("1〜3999 全て正しい" if not wrong else f"誤る数 {len(wrong)}個（例 {wrong[0]}→{to_roman(wrong[0], A[ak])}、正しくは {reference(wrong[0])}）")
                   + ("" if got == b else "。b が戻り値と違う"))
report(correct, notes)
