# alg-0139：Point の shift（自分を書き換える）と shifted（新しいインスタンスを返す）
from pseudo import report

class Point:
    def __init__(self, x0, y0):
        self.x, self.y = x0, y0
    def shift(self, dx, dy):
        self.x += dx; self.y += dy
    def shifted(self, dx, dy):
        return Point(self.x + dx, self.y + dy)

def main(copy_on_assign=False):
    p = Point(1, 2)
    q = Point(p.x, p.y) if copy_on_assign else p   # 参照の代入（比較用に値のコピーとした場合も）
    r = p.shifted(3, 0)
    q.shift(0, 4)
    r.shift(1, 1)
    q = r.shifted(0, -2)
    p.shift(q.x, 0)
    return [p.x, p.y, q.x, q.y]

got = main()
alt = main(copy_on_assign=True)
OPTIONS = {"ア": [6, 2, 5, 1], "イ": [6, 6, 5, 1], "ウ": [6, 6, 5, 3], "エ": [10, 5, 10, 5], "オ": [1, 6, 5, 1]}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == got
    notes[m] = f"{v}：{'一致' if ok else '不一致'}（実行結果 {got}。q←p を値のコピーと誤読すると {alt}）"
    if ok: correct.append(m)
report(correct, notes)
