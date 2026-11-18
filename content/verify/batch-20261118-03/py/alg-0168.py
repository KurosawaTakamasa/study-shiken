# alg-0168 の検証：空欄 a の各候補で toRoman を実行し，1〜3999 の全てで
# 問題文の規則（IV・IX・XL・XC・CD・CM を使う標準の表記）と比べる。あわせて toRoman(2649) を求める。
from pseudo import Array, report

VAL = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1]
SYM = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"]

def to_roman(n, a_cond):
    val, sym = Array(VAL), Array(SYM)
    r = ""
    for i in range(1, val.length + 1):
        guard = 0
        while a_cond(n, val[i]):
            r = r + sym[i]; n = n - val[i]
            guard += 1
            if guard > 10000:
                raise RuntimeError("無限ループ")
    return r

def roman_ref(n):
    # 独立した作り方：位ごとの決まった表記を並べる
    th = ["", "M", "MM", "MMM"]
    hu = ["", "C", "CC", "CCC", "CD", "D", "DC", "DCC", "DCCC", "CM"]
    te = ["", "X", "XX", "XXX", "XL", "L", "LX", "LXX", "LXXX", "XC"]
    on = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"]
    return th[n // 1000] + hu[n // 100 % 10] + te[n // 10 % 10] + on[n % 10]

assert roman_ref(14) == "XIV" and roman_ref(2026) == "MMXXVI"
A = {">": lambda n, v: n > v, "≧": lambda n, v: n >= v}
OPTIONS = {"ア": (">", "MMDCXLVIII"), "イ": (">", "MMDCXLIX"), "ウ": ("≧", "MMDCXXXXVIIII"), "エ": ("≧", "MMDCXLIX")}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [n for n in range(1, 4000) if to_roman(n, A[a]) != roman_ref(n)]
    got = to_roman(2649, A[a])
    notes[mark] = f"toRoman(2649) → {got}（b は {b}）／" + (
        "1〜3999 の全てで正しい" if not bad else f"{len(bad)} 件誤り（例：{bad[0]} → {to_roman(bad[0], A[a])}，正しくは {roman_ref(bad[0])}）")
    if not bad and got == b == roman_ref(2649):
        correct.append(mark)
report(correct, notes)
