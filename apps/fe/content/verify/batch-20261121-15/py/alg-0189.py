# alg-0189：最後に交換した位置を使うバブルソート。空欄 a と比較回数 b を実行で確かめる。
from pseudo import Array, report

MARKS = ["ア", "イ", "ウ", "エ", "オ", "カ"]
A = {"pos": lambda pos, last: pos, "pos+1": lambda pos, last: pos + 1,
     "pos-1": lambda pos, last: pos - 1, "last-1": lambda pos, last: last - 1}
ROWS = [("pos", 13), ("pos", 16), ("pos", 28), ("pos+1", 13), ("pos-1", 13), ("last-1", 13)]

def bubble(vals, a):
    data = Array(vals)
    last = data.length
    cnt = 0
    guard = 0
    while last > 1:
        pos = 0
        for j in range(1, last - 1 + 1):
            cnt += 1
            if data[j] > data[j + 1]:
                data[j], data[j + 1] = data[j + 1], data[j]
                pos = j
        last = a(pos, last)
        guard += 1
        if guard > 1000:
            raise RuntimeError("終わらない")
    return cnt, data.to_list()

EX = [3, 5, 2, 1, 4, 7, 6, 8]
BOUND = [[1], [2, 1], [1, 2, 3], [5, 4, 3, 2, 1], [2, 1, 3, 3, 0]]
correct, notes = [], {}
for mark, (a, b) in zip(MARKS, ROWS):
    try:
        cnt, res = bubble(EX, A[a])
        sorted_ok = all(bubble(v, A[a])[1] == sorted(v) for v in BOUND + [EX])
        ok = sorted_ok and cnt == b
        notes[mark] = f"a={a}：戻り値 {cnt}（解答群 {b}）、結果 {res}、全ケース昇順={sorted_ok}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
