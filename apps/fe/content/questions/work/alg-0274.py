"""
alg-0274（状態を保存して元に戻すクラス：保存したのが同じインスタンスの参照か，写しか）のトレース表を作るプログラム。
手続 main と同じ操作を行い，メソッドを1回呼ぶたびに，操作・pos の座標・saved の座標・
pos と saved が同じインスタンスかどうかを，トレース表の1行として出力します。
あわせて，誤りの選択肢が「参照と写しの取り違え」から出てくる値であることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Point:
    def __init__(self, x0, y0):
        self.x, self.y = x0, y0

    def move(self, dx, dy):
        self.x += dx
        self.y += dy


class Robot:
    """
    mark_copies … mark が写しを保存すると考えた場合 True（正しくは False：参照を保存する）
    markcopy_copies … markCopy が写しを保存する場合 True（正しい）
    back_copies … back が saved の写しを pos に入れると考えた場合 True（正しくは False：参照を代入する）
    """

    def __init__(self, mark_copies=False, markcopy_copies=True, back_copies=False):
        self.pos = Point(0, 0)
        self.saved = None
        self.mc, self.mcc, self.bc = mark_copies, markcopy_copies, back_copies

    def go(self, dx, dy):
        self.pos.move(dx, dy)

    def jump(self, x, y):
        self.pos = Point(x, y)

    def mark(self):
        self.saved = Point(self.pos.x, self.pos.y) if self.mc else self.pos

    def markCopy(self):
        self.saved = Point(self.pos.x, self.pos.y) if self.mcc else self.pos

    def back(self):
        self.pos = Point(self.saved.x, self.saved.y) if self.bc else self.saved


def fmt(p):
    return "未定義" if p is None else f"({p.x}，{p.y})"


def main(trace=False, **model):
    r = Robot(**model)
    out = []
    steps = [("go", (2, 3)), ("mark", ()), ("go", (1, 1)), ("back", ()), ("out", ()),
             ("markCopy", ()), ("go", (5, 0)), ("back", ()), ("out", ()),
             ("go", (0, 2)), ("jump", (10, 10)), ("back", ()), ("out", ())]
    for name, args in steps:
        if name == "out":
            out.append(f"{r.pos.x}，{r.pos.y}")
            continue
        getattr(r, name)(*args)
        if trace:
            same = "―" if r.saved is None else ("同じ" if r.pos is r.saved else "別")
            emit([f"{name}({', '.join(map(str, args))})", fmt(r.pos), fmt(r.saved), same])
    return out


CHOICES = {
    "ア": ["2，3", "2，3", "2，3"],
    "イ": ["2，3", "7，3", "7，5"],
    "ウ": ["3，4", "3，4", "3，4"],
    "エ": ["3，4", "3，4", "3，6"],
    "オ": ["3，4", "8，4", "8，6"],
}
assert main(trace=True) == CHOICES["エ"]
# ア：保存と復元がどれも写しだと考えた場合
assert main(mark_copies=True, back_copies=True) == CHOICES["ア"]
# イ：mark と markCopy の働きを逆に考えた場合（mark が写し，markCopy が参照）
assert main(mark_copies=True, markcopy_copies=False) == CHOICES["イ"]
# ウ：back の後に pos と saved が同じインスタンスになることを見落とした場合（back だけ写しと考えた）
assert main(back_copies=True) == CHOICES["ウ"]
# オ：markCopy も参照を保存すると考えた場合
assert main(markcopy_copies=False) == CHOICES["オ"]
assert len({tuple(v) for v in CHOICES.values()}) == 5
