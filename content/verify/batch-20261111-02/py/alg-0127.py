# alg-0127 再帰下降法の式の計算。実行して expr() の戻り値と factor の呼出し回数を求める。
from pseudo import Array, report

def run(chars):
    s = Array(chars)
    pos = [1]
    fc = [0]
    def digit(c): return int(c)
    def expr():
        v = term()
        while s[pos[0]] == "+" or s[pos[0]] == "−":
            if s[pos[0]] == "+":
                pos[0] += 1; v = v + term()
            else:
                pos[0] += 1; v = v - term()
        return v
    def term():
        v = factor()
        while s[pos[0]] == "×":
            pos[0] += 1; v = v * factor()
        return v
    def factor():
        fc[0] += 1
        if s[pos[0]] == "(":
            pos[0] += 1; v = expr(); pos[0] += 1
        else:
            v = digit(s[pos[0]]); pos[0] += 1
        return v
    return expr(), fc[0]

v, f = run(["9", "−", "2", "−", "(", "1", "+", "3", ")", "×", "2", "$"])
print(v, f, "参考 9-2-(1+3)*2 =", 9 - 2 - (1 + 3) * 2)
# 境界：数字1文字、括弧だけ
print(run(["7", "$"]), run(["(", "2", ")", "$"]))

OPTIONS = {"ア": (-1, 6), "イ": (6, 6), "ウ": (15, 6), "エ": (-1, 5), "オ": (-1, 7)}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    notes[m] = f"a一致={a == v}, b一致={b == f}（実行：戻り値={v}, factor {f} 回）"
    if a == v and b == f:
        correct.append(m)
report(correct, notes)
