# alg-0203：優先度付きの印刷待ちキュー。
from pseudo import Array, report

def print_order(pri, target, cond):
    queue = Array([])
    count = 0
    for i in range(1, pri.length + 1):
        queue.append(i)
    steps = 0
    while queue.length > 0:
        steps += 1
        if steps > 10000:
            raise RuntimeError("終わらない")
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

def reference(pri, target):  # 問題文の手順(1)〜(3)を素直に書いたもの
    q = list(range(1, len(pri) + 1)); cnt = 0
    while q:
        d = q.pop(0)
        if any(pri[x - 1] > pri[d - 1] for x in q):
            q.append(d)
        else:
            cnt += 1
            if d == target:
                return cnt
    return 0

CONDS = {
    "pri[i]>pri[doc]": lambda p, q, i, d: p[i] > p[d],
    "pri[queue[i]]>=pri[doc]": lambda p, q, i, d: p[q[i]] >= p[d],
    "pri[queue[i]]>pri[doc]": lambda p, q, i, d: p[q[i]] > p[d],
}
OPTIONS = {"ア": ("pri[i]>pri[doc]", 3), "イ": ("pri[queue[i]]>=pri[doc]", 3),
           "ウ": ("pri[queue[i]]>pri[doc]", 3), "エ": ("pri[queue[i]]>pri[doc]", 4),
           "オ": ("pri[queue[i]]>pri[doc]", 6)}
EX = [2, 5, 3, 5, 2, 3]
EXTRA = [([1], 1), ([3, 3, 3], 2), ([1, 9, 1, 1, 1, 1], 1), ([2, 1, 4, 3], 2), ([5, 1, 5], 3)]
correct, notes = [], {}
for mk, (cn, b) in OPTIONS.items():
    try:
        got = print_order(Array(EX), 6, CONDS[cn])
        ext = [print_order(Array(p), t, CONDS[cn]) == reference(p, t) for p, t in EXTRA]
        ok = got == b and got == reference(EX, 6) and all(ext)
        notes[mk] = f"a={cn} 戻り値={got} (正しい手順では {reference(EX,6)}) 記述b={b} 追加の入力で一致={ext}"
    except Exception as e:
        ok, notes[mk] = False, f"a={cn} 実行時エラー：{e}"
    if ok:
        correct.append(mk)
report(correct, notes)
