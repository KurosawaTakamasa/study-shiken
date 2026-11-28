# alg-0203：空欄 a の各式で printOrder を実行し、例の戻り値と b を比べる。
# ほかの入力でも、問題文の手順（キューのシミュレーション）と一致するか確かめる。
import itertools
from pseudo import Array, report

class Endless(Exception):
    pass

def print_order(pri, target, cond, limit=10000):
    # ≧ の式では同じ優先度の文書が回り続けて終わらないことがあるので、取り出しの回数に上限を付ける
    steps = 0
    queue = Array([])
    count = 0
    for i in range(1, pri.length + 1):
        queue.append(i)
    while queue.length > 0:
        steps += 1
        if steps > limit:
            raise Endless("繰返しが終わらない（取り出しが上限を超えた）")
        doc = queue[1]
        queue.remove_first()
        higher = False
        for i in range(1, queue.length + 1):
            if cond(pri, queue, i, doc):
                higher = True
        if higher:
            queue.append(doc)
        else:
            count += 1
            if doc == target:
                return count
    return 0

def reference(pri_list, target):
    q = list(range(1, len(pri_list) + 1)); cnt = 0
    while q:
        d = q.pop(0)
        if any(pri_list[x - 1] > pri_list[d - 1] for x in q):
            q.append(d)
        else:
            cnt += 1
            if d == target:
                return cnt
    return 0

CONDS = {
    "pri[i] > pri[doc]": lambda pri, q, i, doc: pri[i] > pri[doc],
    "pri[queue[i]] ≧ pri[doc]": lambda pri, q, i, doc: pri[q[i]] >= pri[doc],
    "pri[queue[i]] > pri[doc]": lambda pri, q, i, doc: pri[q[i]] > pri[doc],
}
OPTIONS = {
    "ア": ("pri[i] > pri[doc]", 3),
    "イ": ("pri[queue[i]] ≧ pri[doc]", 3),
    "ウ": ("pri[queue[i]] > pri[doc]", 3),
    "エ": ("pri[queue[i]] > pri[doc]", 4),
    "オ": ("pri[queue[i]] > pri[doc]", 6),
}
EX = [2, 5, 3, 5, 2, 3]
print("reference example:", reference(EX, 6))
tests = []
for n in range(1, 5):
    for pr in itertools.product([1, 2, 3], repeat=n):
        for t in range(1, n + 1):
            tests.append((list(pr), t))

correct, notes = [], {}
for mark, (cname, bval) in OPTIONS.items():
    cond = CONDS[cname]
    try:
        got = print_order(Array(EX), 6, cond)
        bad = None
        for pr, t in tests:
            try:
                r = print_order(Array(pr), t, cond)
            except Endless:
                r = "終わらない"
            if r != reference(pr, t):
                bad = (pr, t, r); break
        ok = bad is None and got == bval
        notes[mark] = f"a={cname}: 例の戻り値 {got}（b の選択肢 {bval}）、全探索で手順どおり={bad is None}" + (f"（反例 {bad}）" if bad else "")
    except Exception as e:
        ok = False
        notes[mark] = f"a={cname}: 実行時エラーまたは終わらない：{e!r}（b の選択肢 {bval}）"
    if ok:
        correct.append(mark)
report(correct, notes)
