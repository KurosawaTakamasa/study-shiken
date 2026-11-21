# alg-0188：状態遷移表による数値表記の判定。空欄 a を当てはめ、(1)〜(5) と境界を実行で確かめる。
import re
from pseudo import Array2D, report

MARKS = ["ア", "イ", "ウ", "エ", "オ", "カ"]
NEXT = Array2D([[2, 3, 6, 6], [6, 3, 6, 6], [6, 3, 4, 6], [6, 5, 6, 6], [6, 5, 6, 6]])
def kind(ch):
    if ch in "+-": return 1
    if ch in "0123456789": return 2
    if ch == ".": return 3
    return 4

A = {"ge3": lambda s: s >= 3 and s != 6, "ne6": lambda s: s != 6, "3or5": lambda s: s == 3 or s == 5}
ROWS = [("ge3", "(1)，(2)，(3)"), ("ne6", "(1)，(2)，(3)，(5)"), ("3or5", "(1)，(2)"),
        ("3or5", "(1)，(2)，(3)"), ("3or5", "(1)，(2)，(4)"), ("3or5", "(1)，(2)，(3)，(4)")]

def is_number(s, a):
    state, i = 1, 1
    while i <= len(s) and state != 6:
        state = NEXT[state, kind(s[i - 1])]
        i += 1
    return a(state)

ITEMS = ["+7", "-12.5", "12.", ".5", "-"]
BOUND = ["", "0", "+", "1.", "1.2.3", "a", "-0.00", "1..2", "+-1", "7x"]
def truth(s): return re.fullmatch(r"[+-]?[0-9]+(\.[0-9]+)?", s) is not None

correct, notes = [], {}
for mark, (a, b) in zip(MARKS, ROWS):
    try:
        trues = [f"({k+1})" for k, s in enumerate(ITEMS) if is_number(s, A[a])]
        bstr = "，".join(trues)
        prog_ok = all(is_number(s, A[a]) == truth(s) for s in ITEMS + BOUND)
        ok = prog_ok and bstr == b
        notes[mark] = f"a={a}：true になるもの {bstr}（解答群 {b}）、図の定義と全て一致={prog_ok}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
