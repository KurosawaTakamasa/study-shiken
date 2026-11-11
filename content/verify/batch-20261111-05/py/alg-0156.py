# alg-0156 中置記法から後置記法：空欄 a と b（戻り値）
from pseudo import Array, report

def prec(c):
    if c in ("*", "/"):
        return 2
    elif c in ("+", "-"):
        return 1
    return 0

def to_postfix(s, a):
    st = Array([])
    out = ""
    for i in range(1, len(s) + 1):
        c = s[i - 1]                       # s の i 文字目
        if c == "(":
            st.append(c)
        elif c == ")":
            while st[st.length] != "(":
                out += st[st.length]; st.remove_last()
            st.remove_last()
        elif prec(c) > 0:
            while st.length > 0 and a(prec(st[st.length]), prec(c)):
                out += st[st.length]; st.remove_last()
            st.append(c)
        else:
            out += c
    while st.length > 0:
        out += st[st.length]; st.remove_last()
    return out

def eval_postfix(p, env):
    stk = []
    for ch in p:
        if ch.isalpha():
            stk.append(env[ch])
        else:
            y = stk.pop(); x = stk.pop()
            stk.append({"+": x + y, "-": x - y, "*": x * y, "/": x / y}[ch])
    return stk[0]

OPTIONS = {"ア": (lambda t, c: t > c, "abcd+e/*f+-"), "イ": (lambda t, c: t >= c, "abcd+*e/-f+"),
           "ウ": (lambda t, c: t >= c, "abcd+e/*-f+"), "エ": (lambda t, c: t <= c, "abcd+*e/-f+"),
           "オ": (lambda t, c: t > c, "abcd+*e/-f+")}
EXPRS = ["a-b*(c+d)/e+f", "a-b-c", "a/b/c", "a-b+c", "a*b/c*d", "a", "(a+b)*c", "a+b*c-d/e"]
env = {ch: v for ch, v in zip("abcdef", [7.0, 3.0, 2.0, 5.0, 4.0, 11.0])}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        bad = None
        for e in EXPRS:
            p = to_postfix(e, a)
            if abs(eval_postfix(p, env) - eval(e, {}, env)) > 1e-9:
                bad = (e, p); break
        v = to_postfix("a-b*(c+d)/e+f", a)
        ok = bad is None and v == b
        notes[mark] = f"計算順序の正しさ:{'OK' if bad is None else 'NG ' + str(bad)} 例の戻り値={v}（選択肢のb={b}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
