# alg-0128 部分和の探索。実行して出力の順と canMake の呼出し回数を求める。
from pseudo import Array, report

def run(vals, k0, rest0):
    w = Array(vals)
    out, calls = [], [0]
    def canMake(k, rest):
        calls[0] += 1
        if rest == 0: return True
        if k > w.length: return False
        if w[k] > rest: return False
        if canMake(k + 1, rest - w[k]) == True:
            out.append(w[k])
            return True
        return canMake(k + 1, rest)
    r = canMake(k0, rest0)
    return r, out, calls[0]

r, out, calls = run([2, 4, 5, 7, 9], 1, 16)
print(r, out, calls)
assert r and sum(out) == 16
# 境界：rest 0、作れない値
print(run([2, 4, 5, 7, 9], 1, 0), run([2, 4, 5, 7, 9], 1, 1), run([2, 4, 5, 7, 9], 1, 28))

OPTIONS = {"ア": ([2, 5, 9], 14), "イ": ([9, 5, 2], 14), "ウ": ([9, 5, 2], 24), "エ": ([7, 5, 4], 14), "オ": ([2, 5, 9], 24)}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    notes[m] = f"a一致={a == out}, b一致={b == calls}（実行：出力={out}, 呼出し {calls} 回）"
    if a == out and b == calls:
        correct.append(m)
report(correct, notes)
