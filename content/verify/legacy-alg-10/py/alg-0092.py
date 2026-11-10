"""
alg-0092：最も近い点の探索（最近傍法）
  関数 nearest は，点 (qx, qy) からのマンハッタン距離（|x差|+|y差|）が最も小さい点のラベルを返す。
  同じ距離なら要素番号が小さい点を返す。空欄 a は距離の式，空欄 b は nearest(3, 4) の戻り値。

確かめ方：
  - 各選択肢の式 a を入れて nearest を実行し，正しい距離で選んだ答え（全探索で求めた答え）と比べる。
  - 問題文の例 nearest(3, 4) の戻り値が，選択肢の b と一致するかも確かめる。
  - 符号つきの差を足す誤りが見つかるよう，負の差が出る点・同じ距離の点・点が1つだけの場合も試す。
"""
from pseudo import Array, report

# 大域: 整数型の配列: px, py ／ 大域: 文字型の配列: label
px = py = label = None


def nearest(qx, qy, a):
    # 整数型: best ← 1
    best = 1
    # 整数型: bestD ← abs(px[1] − qx) + abs(py[1] − qy)
    bestD = abs(px[1] - qx) + abs(py[1] - qy)
    # for (i を 2 から pxの要素数 まで 1 ずつ増やす)
    for i in range(2, px.length + 1):
        d = a(i, qx, qy)            # d ← {{a}}
        if d < bestD:               # if (d < bestD)
            best = i                #   best ← i
            bestD = d               #   bestD ← d
    return label[best]              # return label[best]


def expected(qx, qy):
    """正しい距離で全探索した答え（同じ距離なら要素番号が小さいほう）"""
    ds = [abs(px[i] - qx) + abs(py[i] - qy) for i in range(1, px.length + 1)]
    return label[ds.index(min(ds)) + 1]


OPTIONS = {
    "ア": (lambda i, qx, qy: (px[i] - qx) + (py[i] - qy), "A"),
    "イ": (lambda i, qx, qy: abs(px[i] - qx + py[i] - qy), "B"),
    "ウ": (lambda i, qx, qy: abs(px[i] - qx) + abs(py[i] - qy), "B"),
    "エ": (lambda i, qx, qy: abs(px[i] - qx) + abs(py[i] - qy), "C"),
}

# (px, py, label, qx, qy)
CASES = [
    ([1, 4, 2, 6], [1, 2, 5, 6], ["A", "B", "C", "D"], 3, 4),   # 問題文の例
    ([5, 0, 3], [5, 0, 3], ["P", "Q", "R"], 4, 4),              # 符号つきだと遠い点が選ばれる
    ([0, 10, 4], [10, 0, 6], ["P", "Q", "R"], 5, 5),            # x差とy差が打ち消し合う
    ([2, 4], [2, 4], ["P", "Q"], 3, 3),                         # 同じ距離（要素番号の小さいほう）
    ([7], [7], ["Z"], 0, 0),                                    # 点が1つだけ
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got, want = [], []
        for x, y, lb, qx, qy in CASES:
            px, py, label = Array(x), Array(y), Array(lb)
            got.append(nearest(qx, qy, a))
            want.append(expected(qx, qy))
        px, py, label = Array([1, 4, 2, 6]), Array([1, 2, 5, 6]), Array(["A", "B", "C", "D"])
        ex = nearest(3, 4, a)
        a_ok = got == want
        b_ok = (b == expected(3, 4))
        ok = a_ok and b_ok
        notes[mark] = f"a の結果 {got}（期待 {want}）→ {'一致' if a_ok else '不一致'}；例 nearest(3,4)={ex}，正しい値 {expected(3, 4)}，b={b} → {'一致' if b_ok else '不一致'}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
