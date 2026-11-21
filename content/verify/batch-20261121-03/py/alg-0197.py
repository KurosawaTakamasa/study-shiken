# alg-0197：渦巻き状に番号を振る spiral。空欄 a・b を入れて実行し，素朴なシミュレーションと比べる
from pseudo import Array2D, report


def spiral(h, w, a, b):
    seat = Array2D.of_size(h, w, fill=0)
    top, bottom, left, right = 1, h, 1, w
    n = 1
    st = {}
    while top <= bottom and left <= right:
        for i in range(left, right + 1):
            seat[top, i] = n; n += 1
        top += 1
        for i in range(a(top), bottom + 1):
            seat[i, right] = n; n += 1
        right -= 1
        if b(top, bottom, left, right):
            for i in range(right, left - 1, -1):
                seat[bottom, i] = n; n += 1
            bottom -= 1
        if left <= right:
            for i in range(bottom, top - 1, -1):
                seat[i, left] = n; n += 1
            left += 1
    return seat


def reference(h, w):
    """向きを変えながら進む素朴な方法で作った正しい渦巻き（1始まりの list of list）"""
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


A = {"top": lambda t: t, "top + 1": lambda t: t + 1}
B = {"top ≦ bottom": lambda t, bo, l, r: t <= bo, "left ≦ right": lambda t, bo, l, r: l <= r}
OPTIONS = {
    "ア": ("top", "top ≦ bottom", 11),
    "イ": ("top", "top ≦ bottom", 13),
    "ウ": ("top", "left ≦ right", 11),
    "エ": ("top", "left ≦ right", 13),
    "オ": ("top + 1", "top ≦ bottom", 10),
    "カ": ("top + 1", "left ≦ right", 12),
}
assert reference(3, 3) == [[1, 2, 3], [8, 9, 4], [7, 6, 5]]
SIZES = [(h, w) for h in range(1, 7) for w in range(1, 7)]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    bad = []
    v = None
    for h, w in SIZES:
        try:
            got = spiral(h, w, A[a], B[b]).to_lists()
            if got != reference(h, w):
                bad.append((h, w))
        except Exception as e:
            bad.append((h, w, f"エラー {e}"))
    try:
        v = spiral(3, 4, A[a], B[b])[2, 2]
    except Exception as e:
        v = f"エラー {e}"
    ok = not bad and v == c and reference(3, 4)[1][1] == c
    notes[mark] = f"spiral(3,4) の seat[2,2]={v}（正しくは {reference(3, 4)[1][1]}），c={c}，正しくない大きさ {bad[:4]}"
    if ok:
        correct.append(mark)
report(correct, notes)
