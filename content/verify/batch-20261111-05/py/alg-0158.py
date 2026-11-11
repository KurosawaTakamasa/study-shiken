# alg-0158 ラウンドロビン：空欄 a と b（戻り値）
import random
from pseudo import Array, report

def round_robin(need, q, a):
    n = need.length
    rest = Array([0] * n); fin = Array([0] * n); queue = Array([])
    time = 0
    for i in range(1, n + 1):
        rest[i] = need[i]; queue.append(i)
    while queue.length > 0:
        p = queue[1]
        queue.remove_first()
        run = a(q, rest[p])
        time += run
        rest[p] -= run
        if rest[p] > 0:
            queue.append(p)
        else:
            fin[p] = time
    return fin.to_list()

def ref(need, q):
    # 問題文どおりのシミュレーション（最大 q だけ実行、終われば終了時刻を記録）
    from collections import deque
    rest = list(need); fin = [0] * len(need); dq = deque(range(len(need))); t = 0
    while dq:
        p = dq.popleft(); r = min(q, rest[p]); t += r; rest[p] -= r
        if rest[p] > 0: dq.append(p)
        else: fin[p] = t
    return fin

OPTIONS = {"ア": (lambda q, r: min(q, r), [14, 4, 17, 13]), "イ": (lambda q, r: q, [16, 4, 20, 14]),
           "ウ": (lambda q, r: max(q, r), [5, 7, 14, 17]), "エ": (lambda q, r: min(q, r), [13, 2, 16, 12]),
           "オ": (lambda q, r: q, [14, 4, 17, 13])}
random.seed(8)
cases = [([5, 2, 7, 3], 2), ([1], 1), ([3], 5), ([2, 2], 2)] + [([random.randint(1, 8) for _ in range(random.randint(1, 5))], random.randint(1, 4)) for _ in range(300)]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        bad = next(((nd, q) for nd, q in cases if round_robin(Array(nd), q, a) != ref(nd, q)), None)
        v = round_robin(Array([5, 2, 7, 3]), 2, a)
        ok = bad is None and v == b
        notes[mark] = f"問題文の方式どおりか:{'OK' if bad is None else 'NG ' + str(bad)} 例の戻り値={v}（選択肢のb={b}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
