# alg-0020：逆ポーランド記法の計算。戻り値 a と st の要素数の最大値 b
from pseudo import Array, report

def calc(tokens):
    st = Array([])
    mx = 0
    for i in range(1, tokens.length + 1):
        t = tokens[i]
        if t in ("+", "−", "×"):
            y = st[st.length]; st.remove_last()
            x = st[st.length]; st.remove_last()
            st.append(x + y if t == "+" else x - y if t == "−" else x * y)
        else:
            st.append(int(t))
        mx = max(mx, st.length)
    return st[1], mx

print("例 (3+4)×2 =", calc(Array(["3", "4", "+", "2", "×"])))
val, mx = calc(Array(["3", "4", "+", "2", "×", "7", "5", "−", "−"]))
print("戻り値", val, "最大要素数", mx)
OPTIONS = {"ア": (12, 2), "イ": (12, 3), "ウ": (-16, 3), "エ": (26, 3)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a, b) == (val, mx)
    notes[mark] = f"a={a}, b={b}（実行結果 {val}, {mx}）"
    if ok:
        correct.append(mark)
report(correct, notes)
