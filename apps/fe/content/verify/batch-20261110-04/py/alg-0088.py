# alg-0088：トポロジカルソート（キュー）。手続 order をそのまま実行し，出力列と各選択肢を比べる。
from pseudo import Array, report

PAIRS = [(1, 4), (3, 2), (2, 5), (4, 5), (3, 6), (5, 6)]

def order(after_lists, cnt_list):
    after = Array([Array(x) for x in after_lists])
    cnt = Array(cnt_list)
    queue = Array([])
    out = []
    for v in range(1, 7):
        if cnt[v] == 0:
            queue.append(v)
    while queue.length > 0:
        v = queue[1]
        queue.remove_first()
        out.append(v)
        for k in range(1, after[v].length + 1):
            w = after[v][k]
            cnt[w] = cnt[w] - 1
            if cnt[w] == 0:
                queue.append(w)
    return out

# 問題文の after・cnt が前後関係の6組と一致しているかも確かめる
after_given = [[4], [5], [2, 6], [5], [6], []]
cnt_given = [0, 1, 0, 1, 2, 2]
after_calc = [sorted(b for a, b in PAIRS if a == v) for v in range(1, 7)]
cnt_calc = [sum(1 for a, b in PAIRS if b == v) for v in range(1, 7)]
assert after_given == after_calc and cnt_given == cnt_calc

def valid(seq):
    pos = {v: i for i, v in enumerate(seq)}
    return sorted(seq) == [1, 2, 3, 4, 5, 6] and all(pos[a] < pos[b] for a, b in PAIRS)

got = order(after_given, cnt_given)
OPTIONS = {"ア": [1, 3, 4, 2, 5, 6], "イ": [3, 1, 2, 4, 5, 6], "ウ": [1, 3, 2, 4, 6, 5], "エ": [1, 2, 3, 4, 5, 6]}
correct, notes = [], {}
for m, seq in OPTIONS.items():
    ok = seq == got
    notes[m] = f"order の出力 {got} と{'一致' if ok else '不一致'}。前後関係を{'守る' if valid(seq) else '守らない'}並び"
    if ok:
        correct.append(m)
report(correct, notes)
