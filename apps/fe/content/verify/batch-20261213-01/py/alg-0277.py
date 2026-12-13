# alg-0277 差分の配列による区間加算：a・b の各組合せで staff を実行し、素直に足した結果と比べる
import random
from pseudo import Array, report

def staff(n, l, r, v, a, b):
    diff = Array([0] * (n + 1))
    result = Array([0] * n)
    for k in range(1, l.length + 1):
        diff[l[k]] = diff[l[k]] + v[k]
        a(diff, r, v, k)
    result[1] = diff[1]
    for i in range(2, n + 1):
        result[i] = b(result, diff, i)
    return result.to_list()

def naive(n, l, r, v):
    res = [0] * n
    for L, R, V in zip(l, r, v):
        for d in range(L, R + 1): res[d - 1] += V
    return res

def a1(diff, r, v, k): diff[r[k]] = diff[r[k]] - v[k]
def a2(diff, r, v, k): diff[r[k] + 1] = diff[r[k] + 1] - v[k]
def a3(diff, r, v, k): diff[r[k] + 1] = diff[r[k] + 1] + v[k]
b1 = lambda res, diff, i: res[i - 1] + diff[i]
b2 = lambda res, diff, i: diff[i - 1] + diff[i]

random.seed(1)
CASES = [(6, [2, 1, 4], [4, 2, 6], [3, 5, 2]), (1, [1], [1], [4]), (3, [1], [3], [2])]
for _ in range(30):
    n = random.randint(1, 8); m = random.randint(1, 4)
    ls, rs, vs = [], [], []
    for _ in range(m):
        L = random.randint(1, n); R = random.randint(L, n)
        ls.append(L); rs.append(R); vs.append(random.randint(1, 5))
    CASES.append((n, ls, rs, vs))

OPTIONS = {"ア": (a1, b1), "イ": (a1, b2), "ウ": (a2, b1), "エ": (a2, b2), "オ": (a3, b1), "カ": (a3, b2)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        ex = staff(6, Array([2, 1, 4]), Array([4, 2, 6]), Array([3, 5, 2]), a, b)
        bad = [c for c in CASES if staff(c[0], Array(c[1]), Array(c[2]), Array(c[3]), a, b) != naive(*c)]
        ok = not bad
        notes[mark] = f"問題文の例の結果 {ex}（期待 [5, 8, 3, 5, 2, 2]）、合わない入力 {len(bad)} 件"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
