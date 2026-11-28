# alg-0126 交換による順列の生成。実行して13番目の出力と perm の呼出し回数を求める。
from pseudo import Array, report

def run(chars):
    p = Array(chars)
    out, calls = [], [0]
    def perm(k):
        calls[0] += 1
        if k == p.length:
            out.append("".join(p[i] for i in range(1, p.length + 1)))
            return
        for i in range(k, p.length + 1):
            p[k], p[i] = p[i], p[k]
            perm(k + 1)
            p[k], p[i] = p[i], p[k]
    perm(1)
    return out, calls[0]

out, calls = run(["A", "B", "C", "D"])
print(out, calls)
assert len(out) == 24 and len(set(out)) == 24
a_got = out[13 - 1]
# 境界：1文字、2文字
print(run(["A"]), run(["A", "B"]))

OPTIONS = {"ア": ("CABD", 41), "イ": ("CABD", 24), "ウ": ("CBAD", 41), "エ": ("CBAD", 24), "オ": ("CBAD", 85)}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    notes[m] = f"a一致={a == a_got}, b一致={b == calls}（実行：13番目={a_got}, 呼出し {calls} 回）"
    if a == a_got and b == calls:
        correct.append(m)
report(correct, notes)
