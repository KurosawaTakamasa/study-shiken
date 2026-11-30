# alg-0267：k 人目ごとに抜ける順番（キュー）
from pseudo import Array, report

def leave_order(n, k, cond):
    q = Array([]); order = Array([])
    c = 0
    for i in range(1, n + 1):
        q.append(i)
    steps = 0
    while q.length > 0:
        steps += 1
        if steps > 10000:
            raise RuntimeError("終わらない（無限ループ）")
        x = q[1]
        q.remove_first()
        c = c + 1
        if cond(c, k):
            order.append(x); c = 0
        else:
            q.append(x)
    return order

def josephus(n, k):
    people = list(range(1, n + 1)); res = []; idx = 0
    while people:
        idx = (idx + k - 1) % len(people)
        res.append(people.pop(idx))
    return res

A = {"c = k − 1": lambda c, k: c == k - 1, "c = k": lambda c, k: c == k}
OPTIONS = {"ア": ("c = k − 1", 1), "イ": ("c = k − 1", 6), "ウ": ("c = k", 2),
           "エ": ("c = k", 5), "オ": ("c = k", 7)}
CASES = [(5, 2), (7, 3), (1, 2), (1, 5), (4, 4), (6, 7), (10, 3)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [leave_order(n, k, A[a]).to_list() for n, k in CASES]
        exp = [josephus(n, k) for n, k in CASES]
        o73 = leave_order(7, 3, A[a])
        ok = got == exp and o73[4] == b
        notes[mark] = f"a={a}: 例(5,2)→{got[0]}, (7,3)→{o73.to_list()}（4番目 {o73[4]}）, 選択肢の b={b}, 全ケース一致={got == exp}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
