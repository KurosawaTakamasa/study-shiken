# alg-0197：渦巻き状の番号。空欄 a・b に各選択肢を入れ，いろいろな h・w で正しい渦巻き（参照実装）と比べ，
# さらに spiral(3, 4) の seat[2, 2] が c と一致するかを調べる。
from pseudo import Array2D, report

def spiral(h, w, a, b):
    seat = Array2D.of_size(h, w, 0)
    top, bottom, left, right, n = 1, h, 1, w, 1
    guard = 0
    while top <= bottom and left <= right:
        guard += 1
        if guard > 1000:
            raise RuntimeError("終わらない")
        for i in range(left, right + 1):
            seat[top, i] = n; n += 1
        top = top + 1
        for i in range(a(top), bottom + 1):
            seat[i, right] = n; n += 1
        right = right - 1
        if b(top, bottom, left, right):
            for i in range(right, left - 1, -1):
                seat[bottom, i] = n; n += 1
            bottom = bottom - 1
        if left <= right:
            for i in range(bottom, top - 1, -1):
                seat[i, left] = n; n += 1
            left = left + 1
    return seat

def reference(h, w):
    """方向を変えながら進む，別の方法の渦巻き"""
    g = [[0] * w for _ in range(h)]
    dr, dc = [0, 1, 0, -1], [1, 0, -1, 0]
    r = c = d = 0
    for n in range(1, h * w + 1):
        g[r][c] = n
        nr, nc = r + dr[d], c + dc[d]
        if not (0 <= nr < h and 0 <= nc < w and g[nr][nc] == 0):
            d = (d + 1) % 4
            nr, nc = r + dr[d], c + dc[d]
        r, c = nr, nc
    return g

assert reference(3, 3) == [[1, 2, 3], [8, 9, 4], [7, 6, 5]]   # 問題文の図
A_TOP = lambda top: top
A_TOP1 = lambda top: top + 1
B_TB = lambda t, bo, l, r: t <= bo
B_LR = lambda t, bo, l, r: l <= r
OPTIONS = {
    "ア": (A_TOP, B_TB, 11), "イ": (A_TOP, B_TB, 13), "ウ": (A_TOP, B_LR, 11),
    "エ": (A_TOP, B_LR, 13), "オ": (A_TOP1, B_TB, 10), "カ": (A_TOP1, B_LR, 12),
}
SIZES = [(h, w) for h in range(1, 7) for w in range(1, 7)]
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    bad = []
    v = None
    for h, w in SIZES:
        try:
            if spiral(h, w, a, b).to_lists() != reference(h, w):
                bad.append((h, w))
        except Exception as e:
            bad.append((h, w, str(e)[:30]))
    try:
        v = spiral(3, 4, a, b)[2, 2]
    except Exception as e:
        v = f"エラー {e}"
    ok = not bad and v == c
    notes[m] = f"誤る大きさ {bad[:4]}（{len(bad)}個）, spiral(3,4)[2,2]={v}, c={c}"
    if ok:
        correct.append(m)
report(correct, notes)
