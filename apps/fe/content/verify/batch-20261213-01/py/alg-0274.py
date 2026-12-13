# alg-0274 Robot と Point：参照の代入（mark）と写し（markCopy）の違いを、実際に参照で動かして確かめる
from pseudo import report

class Point:
    def __init__(self, x0, y0):
        self.x, self.y = x0, y0
    def move(self, dx, dy):
        self.x += dx; self.y += dy

class Robot:
    def __init__(self):
        self.pos = Point(0, 0); self.saved = None
    def go(self, dx, dy): self.pos.move(dx, dy)
    def jump(self, x, y): self.pos = Point(x, y)
    def mark(self): self.saved = self.pos            # 同じインスタンスの参照
    def markCopy(self): self.saved = Point(self.pos.x, self.pos.y)   # 写し
    def back(self): self.pos = self.saved

out = []
r = Robot()
r.go(2, 3); r.mark(); r.go(1, 1); r.back(); out.append((r.pos.x, r.pos.y))
r.markCopy(); r.go(5, 0); r.back(); out.append((r.pos.x, r.pos.y))
r.go(0, 2); r.jump(10, 10); r.back(); out.append((r.pos.x, r.pos.y))

OPTIONS = {
    "ア": [(2, 3), (2, 3), (2, 3)],
    "イ": [(2, 3), (7, 3), (7, 5)],
    "ウ": [(3, 4), (3, 4), (3, 4)],
    "エ": [(3, 4), (3, 4), (3, 6)],
    "オ": [(3, 4), (8, 4), (8, 6)],
}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = exp == out
    notes[mark] = f"実行結果 {out}、選択肢 {exp}、{'一致' if ok else '不一致'}"
    if ok: correct.append(mark)
report(correct, notes)
