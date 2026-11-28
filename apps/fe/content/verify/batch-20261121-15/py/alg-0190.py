# alg-0190：削除済みの印を使うオープンアドレス法のロッカー管理。test を実行して a（table）と b（調べた要素数）を求める。
from pseudo import Array, mod, report

MARKS = ["ア", "イ", "ウ", "エ", "オ"]
ROWS = [([-1, 14, 0, 0, 0, 21, 45, 37], 3), ([-1, 14, 0, 0, 0, 21, 45, 37], 4),
        ([-1, 14, 45, 0, 0, 21, -1, 37], 4), ([30, 14, 0, 0, 0, 21, 45, 37], 4),
        ([45, 14, 0, 0, 0, 21, -1, 37], 4)]

table = Array([0] * 8)
probe = []          # find の中で table[i] を調べた要素番号を記録する

def find(x, record=False):
    n = table.length
    i = mod(x, n) + 1
    while True:
        if record: probe.append(i)
        if table[i] == 0:
            break
        if table[i] == x:
            return i
        i = mod(i, n) + 1
    return 0

def add(x):
    n = table.length
    i = mod(x, n) + 1
    pos = 0
    while table[i] != 0:
        if table[i] == x:
            return
        if table[i] == -1 and pos == 0:
            pos = i
        i = mod(i, n) + 1
    if pos == 0:
        pos = i
    table[pos] = x

def remove(x):
    i = find(x)
    if i > 0:
        table[i] = -1

for x in (21, 13, 37, 30, 14):
    add(x)
remove(13)
remove(30)
add(45)
snapshot = table.to_list()
r = find(14, record=True)
n_probe = len(set(probe))
# 「調べた要素の数」は table[i] の値を調べた要素番号 i の個数。find は table[i] ≠ 0 の判定と = x の判定で同じ i を2回見るが、番号の個数として数える。

correct, notes = [], {}
for mark, (a, b) in zip(MARKS, ROWS):
    ok = snapshot == a and n_probe == b and r == 2
    notes[mark] = f"α直前の table {snapshot}（解答群 {a}）、find(14) が調べた番号 {probe}＝{n_probe}個（解答群 {b}）、戻り値 {r}"
    if ok:
        correct.append(mark)
report(correct, notes)
