# alg-0188：状態遷移表で数値の表記を検査する isNumber。空欄 a（true を返す条件）と b（true になる文字列）
from pseudo import Array, Array2D, report
import re, itertools

NEXT = Array2D([[2, 3, 6, 6], [6, 3, 6, 6], [6, 3, 4, 6], [6, 5, 6, 6], [6, 5, 6, 6]])

def kind(ch):
    if ch in "+-": return 1
    if ch in "0123456789": return 2
    if ch == ".": return 3
    return 4

def is_number(s, cond):
    state, i = 1, 1
    while i <= len(s) and state != 6:
        state = NEXT[state, kind(s[i - 1])]   # s の i 文字目（1から数える）
        i += 1
    return cond(state)

def spec(s):  # 図の(i)〜(iii)
    return re.fullmatch(r"[+-]?[0-9]+(\.[0-9]+)?", s) is not None

A1 = lambda st: st >= 3 and st != 6
A2 = lambda st: st != 6
A3 = lambda st: st == 3 or st == 5
OPTIONS = {
    "ア": (A1, [1, 2, 3]), "イ": (A2, [1, 2, 3, 5]), "ウ": (A3, [1, 2, 3]),
    "エ": (A3, [1, 2]), "オ": (A3, [1, 2, 4]), "カ": (A3, [1, 2, 3, 4]),
}
ITEMS = {1: "+7", 2: "-12.5", 3: "12.", 4: ".5", 5: "-"}
# 仕様の確かめ：記号 "+-.0a" からなる長さ0〜4の全ての文字列
ALL = ["".join(p) for n in range(0, 5) for p in itertools.product("+-.0a", repeat=n)]

correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    true_items = [k for k, s in ITEMS.items() if is_number(s, cond)]
    spec_ok = all(is_number(s, cond) == spec(s) for s in ALL)
    ok = spec_ok and true_items == b
    notes[mark] = f"true になる項目 {true_items}，全文字列で仕様どおり={spec_ok}，b={b}"
    if ok:
        correct.append(mark)
report(correct, notes)
