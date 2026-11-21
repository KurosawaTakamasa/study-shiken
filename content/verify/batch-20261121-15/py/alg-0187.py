# alg-0187：補助スタックによる整列。空欄 a を当てはめ、整列結果と moves（b）を確かめる。
from pseudo import Array, report

MARKS = ["ア", "イ", "ウ", "エ", "オ", "カ"]
A = {"<": lambda t, x: t < x, ">": lambda t, x: t > x, ">=": lambda t, x: t >= x}
ROWS = [("<", 4), ("<", 5), (">", 4), (">", 5), (">=", 4), (">=", 5)]

def sort_boxes(vals, a):
    src = Array(vals)
    tmp = Array([])
    moves = 0
    steps = 0
    while src.length > 0:
        x = src[src.length]
        src.remove_last()
        while tmp.length > 0 and a(tmp[tmp.length], x):
            src.append(tmp[tmp.length])
            tmp.remove_last()
            moves += 1
        tmp.append(x)
        steps += 1
        if steps > 10000:
            raise RuntimeError("終わらない")
    return tmp.to_list(), moves

CASES = [[30, 10, 40, 10, 20], [5], [], [3, 3, 3], [1, 2, 3, 4], [4, 3, 2, 1], [2, 7, 1, 8, 2, 8]]
correct, notes = [], {}
for mark, (a, b) in zip(MARKS, ROWS):
    try:
        res = [sort_boxes(c, A[a]) for c in CASES]
        sorted_ok = all(r[0] == sorted(c) for r, c in zip(res, CASES))
        mv = res[0][1]
        ok = sorted_ok and mv == b
        notes[mark] = f"a={a}：例の結果 {res[0]}（b={b}）、全ケース昇順={sorted_ok}、各ケース {res}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
