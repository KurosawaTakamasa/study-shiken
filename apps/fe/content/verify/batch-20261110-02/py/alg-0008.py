# alg-0008：スタックを使った括弧の対応チェック。空欄 a（return の式）と b（check("[()]()") での stack の要素数の最大値）
from pseudo import Array, report

def pair(c):
    return {")": "(", "]": "["}[c]

def check(s, a_kind):
    stack = Array([])
    st = {"max": 0}
    for i in range(1, len(s) + 1):
        c = s[i - 1]  # s の i 文字目
        if c == "(" or c == "[":
            stack.append(c)
            st["max"] = max(st["max"], stack.length)
        else:
            if stack.length == 0:
                return False, st["max"]
            if stack[stack.length] != pair(c):
                return False, st["max"]
            stack.remove_last()
    ret = True if a_kind == "true" else (stack.length == 0)
    return ret, st["max"]

CASES = {"([])": True, "()[]": True, "([)]": False, "(()": False, "": True,
         "(": False, "[[": False, ")": False, "[()]()": True, "((((": False}
OPTIONS = {"ア": ("true", 2), "イ": ("true", 3), "ウ": ("empty", 2), "エ": ("empty", 3)}

_, maxlen = check("[()]()", "empty")
print("check(\"[()]()\") の stack の最大要素数 =", maxlen)
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [s for s, exp in CASES.items() if check(s, a)[0] != exp]
    ok = not bad and b == maxlen
    notes[mark] = f"a={a}: 判定の誤り {bad}; b={b}（実際の最大値 {maxlen}）"
    if ok:
        correct.append(mark)
report(correct, notes)
