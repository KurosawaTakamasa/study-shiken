# alg-0092：最近傍法。空欄 a に各選択肢を入れ nearest(3,4) を実行し，b と照合。関数の説明（最小距離・同点は番号最小）も別の入力で確かめる。
from pseudo import Array, report

def nearest(px, py, label, qx, qy, a):
    best = 1
    bestD = abs(px[1] - qx) + abs(py[1] - qy)
    for i in range(2, px.length + 1):
        d = a(px, py, i, qx, qy)
        if d < bestD:
            best = i; bestD = d
    return label[best]

def spec(px, py, label, qx, qy):
    ds = [abs(x - qx) + abs(y - qy) for x, y in zip(px, py)]
    return label[ds.index(min(ds)) + 1]

A = {
    "s": lambda px, py, i, qx, qy: (px[i] - qx) + (py[i] - qy),
    "t": lambda px, py, i, qx, qy: abs(px[i] - qx + py[i] - qy),
    "u": lambda px, py, i, qx, qy: abs(px[i] - qx) + abs(py[i] - qy),
}
OPTIONS = {"ア": ("s", "A"), "イ": ("t", "B"), "ウ": ("u", "B"), "エ": ("u", "C")}
PX, PY, LB = Array([1, 4, 2, 6]), Array([1, 2, 5, 6]), Array(["A", "B", "C", "D"])
EXTRA = [  # (px, py, label, qx, qy)
    ([0, 5], [0, 5], ["P", "Q"], 5, 5),
    ([3, 1, 5], [3, 1, 5], ["P", "Q", "R"], 3, 3),
    ([0, 2, 0], [0, 0, 2], ["P", "Q", "R"], 1, 1),   # 同点（全部距離2）→ P
    ([7], [7], ["Z"], 0, 0),
    ([4, 0], [0, 4], ["P", "Q"], 0, 0),
]
correct, notes = [], {}
for m, (ak, b) in OPTIONS.items():
    got = nearest(PX, PY, LB, 3, 4, A[ak])
    extra_ok = all(nearest(Array(x), Array(y), Array(l), qx, qy, A[ak]) == spec(Array(x), Array(y), Array(l), qx, qy)
                   for x, y, l, qx, qy in EXTRA)
    ok = got == b and extra_ok and got == spec(PX, PY, LB, 3, 4)
    notes[m] = f"nearest(3,4) の実行結果 {got}（選択肢の b は {b}）。説明どおりの距離で別の入力も正しいか：{extra_ok}"
    if ok:
        correct.append(m)
report(correct, notes)
