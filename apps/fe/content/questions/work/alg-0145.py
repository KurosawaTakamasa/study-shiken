"""
alg-0145（インスタンスの浅いコピーと深いコピー）のトレース表を作るプログラム。
main の文を1つずつ実行し，そのたびに p，q，r の items の各要素が指す Box と，その値 v を出力する。
Box には，生成した順ではなく，p の Box を B1〜B3，copyDeep で作った Box を N1〜N3 と名付けて区別する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Box:
    def __init__(self, v, name):
        self.v = v
        self.name = name  # トレース表用の名前（問題文のクラスにはない）


class Pack:
    def __init__(self, n, prefix="B"):
        self.items = Array([Box(0, f"{prefix}{k}") for k in range(1, n + 1)])

    def copy_shallow(self, mode):
        """mode="same_array"：items の配列そのものを共有すると誤解した場合。"deep"：浅いコピーも深いコピーと同じと誤解した場合"""
        if mode == "deep":
            return self.copy_deep("ok", "M")
        q = Pack(0)
        if mode == "same_array":
            q.items = self.items
        else:
            q.items = Array([self.items[k] for k in range(1, self.items.length + 1)])
        return q

    def copy_deep(self, mode, prefix="N"):
        """mode="shallow"：深いコピーも Box の参照をそのまま入れると誤解した場合"""
        if mode == "shallow":
            return self.copy_shallow("ok")
        r = Pack(0)
        r.items = Array([Box(self.items[k].v, f"{prefix}{k}") for k in range(1, self.items.length + 1)])
        return r


def show(pack):
    if pack is None:
        return "−"
    return "{" + ", ".join(f"{b.name}:{b.v}" for b in pack.items) + "}"


def main(trace=False, mode="ok", assign_copies_value=False):
    """assign_copies_value=True：q.items[3] ← r.items[2] で値 v だけが写されると誤解した場合"""
    p = Pack(3)
    q = r = None

    def step(text):
        if trace:
            out([text, show(p), show(q), show(r)])

    for i in range(1, 4):
        p.items[i].v = i * 10
    step("for の繰返しの後")
    q = p.copy_shallow(mode)
    step("q ← p.copyShallow()")
    r = p.copy_deep(mode)
    step("r ← p.copyDeep()")
    q.items[1].v = 5
    step("q.items[1].v ← 5")
    r.items[2].v = r.items[1].v + 1
    step("r.items[2].v ← r.items[1].v + 1")
    if assign_copies_value:
        q.items[3].v = r.items[2].v
    else:
        q.items[3] = r.items[2]
    step("q.items[3] ← r.items[2]")
    q.items[3].v = q.items[3].v + p.items[3].v
    step("q.items[3].v ← q.items[3].v + p.items[3].v")
    return (p.items[1].v, p.items[2].v, p.items[3].v, r.items[2].v)


result = main(trace=True)
assert result == (5, 20, 30, 41)
assert main(mode="deep") == (10, 20, 30, 41)
assert main(mode="same_array") == (5, 20, 22, 22)
assert main(mode="shallow") == (5, 36, 30, 36)
assert main(assign_copies_value=True) == (5, 20, 22, 11)
choices = {"ア": (10, 20, 30, 41), "イ": (5, 20, 30, 41), "ウ": (5, 20, 22, 22), "エ": (5, 36, 30, 36), "オ": (5, 20, 22, 11)}
assert [k for k, v in choices.items() if v == result] == ["イ"]
