# alg-0298：三角形の種類（判定の順序の誤り）
from pseudo import report

def kind(a, b, c):
    if a == b and b == c: return "正三角形"
    elif a == b or b == c or c == a: return "二等辺三角形"
    elif a + b <= c or b + c <= a or c + a <= b: return "成り立たない"
    else: return "その他"

def spec(a, b, c):
    if a >= b + c or b >= a + c or c >= a + b: return "成り立たない"
    if a == b == c: return "正三角形"
    if a == b or b == c or c == a: return "二等辺三角形"
    return "その他"

OPTIONS = {"ア": (2, 3, 6), "イ": (3, 3, 3), "ウ": (4, 9, 4), "エ": (5, 5, 8), "オ": (6, 7, 6)}
correct, notes = [], {}
for m, args in OPTIONS.items():
    k, s = kind(*args), spec(*args)
    notes[m] = f"kind{args}={k}、図の決め方={s}" + ("（異なる）" if k != s else "（同じ）")
    if k != s: correct.append(m)
report(correct, notes)
