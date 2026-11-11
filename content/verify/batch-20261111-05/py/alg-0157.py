# alg-0157 両端キューで区間の最大値：空欄 a と b（出力の並び）
import random
from pseudo import Array, report

def window_max(data, k, a):
    n = data.length
    dq = Array([0] * n)
    head, tail = 1, 0
    out = []
    for i in range(1, n + 1):
        while tail >= head and data[dq[tail]] <= data[i]:
            tail -= 1
        tail += 1
        dq[tail] = i
        if a(dq[head], i, k):
            head += 1
        if i >= k:
            out.append(data[dq[head]])
    return out

def ref(lst, k):
    return [max(lst[s:s + k]) for s in range(len(lst) - k + 1)]

OPTIONS = {"ア": (lambda h, i, k: h < i - k, [12, 12, 12, 8, 8, 7]),
           "イ": (lambda h, i, k: h <= i - k + 1, [12, 12, 8, 8, 5, 7]),
           "ウ": (lambda h, i, k: h <= i - k, [12, 12, 12, 8, 8, 8]),
           "エ": (lambda h, i, k: h <= i - k, [12, 12, 12, 8, 8, 7]),
           "オ": (lambda h, i, k: h < i - k, [12, 12, 12, 12, 8, 8])}
EX = [4, 2, 12, 3, 8, 5, 1, 7]
random.seed(7)
cases = [(EX, k) for k in range(1, 9)] + [([5], 1), ([3, 3, 3], 2), ([1, 2, 3, 4], 2), ([4, 3, 2, 1], 2)]
for _ in range(300):
    lst = [random.randint(1, 9) for _ in range(random.randint(1, 10))]
    cases.append((lst, random.randint(1, len(lst))))
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        bad = next(((l, k) for l, k in cases if window_max(Array(l), k, a) != ref(l, k)), None)
        v = window_max(Array(EX), 3, a)
        ok = bad is None and v == b
        notes[mark] = f"正しさ:{'OK' if bad is None else 'NG ' + str(bad)} 例の出力={v}（選択肢のb={b}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
