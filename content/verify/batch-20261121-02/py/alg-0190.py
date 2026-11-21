# alg-0190：削除済みの印（−1）を残す線形探査法のハッシュ表。a（α直前の table）と b（find(14) が調べた要素数）
from pseudo import Array, mod, report

table = Array([0] * 8)
probes = 0

def find(x):
    global probes
    n = table.length
    i = mod(x, n) + 1
    while True:
        probes += 1                    # table[i] の値を調べた（while の条件）
        if table[i] == 0:
            break
        if table[i] == x:              # 同じ要素番号を続けて調べるので，数は増やさない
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

add(21); add(13); add(37); add(30); add(14)
remove(13); remove(30); add(45)
before = table.to_list()
probes = 0
r = find(14)
b = probes  # 調べた要素番号 i の個数（同じ i を2回見ても1個）

OPTIONS = {
    "ア": ([-1, 14, 0, 0, 0, 21, 45, 37], 3),
    "イ": ([-1, 14, 0, 0, 0, 21, 45, 37], 4),
    "ウ": ([-1, 14, 45, 0, 0, 21, -1, 37], 4),
    "エ": ([30, 14, 0, 0, 0, 21, 45, 37], 4),
    "オ": ([45, 14, 0, 0, 0, 21, -1, 37], 4),
}
correct, notes = [], {}
for mark, (a, bb) in OPTIONS.items():
    ok = (a == before) and (bb == b)
    notes[mark] = f"実行の table={before}，find(14)={r}，調べた数={b}；選択肢 a={a} b={bb} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
