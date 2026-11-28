# alg-0133：式を表す2分木の値 calc(1)
from pseudo import Array, report

sym = Array(["×", "−", "3", "−", "−", "9", "8", "×", "5", "1", "2"])
left = Array([4, 7, 0, 6, 9, 0, 0, 11, 0, 0, 0])
right = Array([2, 5, 0, 8, 10, 0, 0, 3, 0, 0, 0])

def toInt(s): return int(s)

def calc(p, sub):
    if left[p] == 0:
        return toInt(sym[p])
    x = calc(left[p], sub)
    y = calc(right[p], sub)
    if sym[p] == "+":
        return x + y
    elif sym[p] == "−":
        return sub(x, y)
    else:
        return x * y

def infix(p):
    if left[p] == 0: return sym[p]
    return "(" + infix(left[p]) + sym[p] + infix(right[p]) + ")"
expr = infix(1)
print("式:", expr)
true_val = eval(expr.replace("×", "*").replace("−", "-"))
print("式の値:", true_val)

A = {"x − y": lambda x, y: x - y, "y − x": lambda x, y: y - x}
OPTIONS = {"ア": ("x − y", 12), "イ": ("x − y", 6), "ウ": ("x − y", 84), "エ": ("y − x", 36), "オ": ("y − x", 12)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        r = calc(1, A[a])
        # 問題文の例 7 − 4 = 3 で a を確かめる
        ex = A[a](7, 4)
        ok = r == b and ex == 3 and r == true_val
        notes[mark] = f"a={a}: calc(1)={r}, 例 7−4 → {ex}, b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー {e}"
    if ok:
        correct.append(mark)
report(correct, notes)
