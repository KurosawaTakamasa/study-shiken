"""
alg-0210（返却されたインスタンスを使い回す貸出し）のトレース表を作るプログラム。
クラス Tablet と Pool を問題文どおりに動かし，main の文を1つ実行するたびに，
実行した文・created・free の中身（id の並び）・id 1 と id 2 のインスタンスの size を，トレース表の1行として出力します。
あわせて，誤りの選択肢が，よくある誤解（毎回新しく生成する，先に返却されたものから貸す，
初期化しない，返却した後の変数 a は別のインスタンスになる）をしたときの結果であり，
正解とは一致しないことを assert で確かめます（print はしません）。
"""
import copy
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Tablet:
    def __init__(self, n):
        self.id = n
        self.size = 1

    def reset(self):
        self.size = 1


class Pool:
    """
    mode：correct＝問題文どおり，new＝毎回新しく生成する，fifo＝先に返却されたものから貸す，
          noreset＝返却のときに初期化しない，copy＝返却すると元の変数とは別のインスタンスになると考える
    """

    def __init__(self, mode):
        self.free = Array([])
        self.created = 0
        self.mode = mode
        self.all = []  # トレース表のために，生成したインスタンスを覚えておく

    def borrow(self):
        if self.mode != "new" and self.free.length > 0:
            if self.mode == "fifo":
                return self.free.remove_first()
            return self.free.remove_last()
        self.created += 1
        t = Tablet(self.created)
        self.all.append(t)
        return t

    def give_back(self, x):
        if self.mode == "copy":
            x = copy.copy(x)
        if self.mode != "noreset":
            x.reset()
        self.free.append(x)


def main(mode="correct", trace=False):
    p = Pool(mode)
    v = {}

    def step(text):
        if trace:
            sizes = [str(t.size) for t in p.all[:2]] + ["−"] * (2 - len(p.all[:2]))
            ids = "{" + ", ".join(str(t.id) for t in p.free) + "}"
            emit([text, p.created, ids] + sizes)

    v["a"] = p.borrow(); step("a ← p.borrow()")
    v["a"].size = 4; step("a.size ← 4")
    v["b"] = p.borrow(); step("b ← p.borrow()")
    v["b"].size = 2; step("b.size ← 2")
    p.give_back(v["a"]); step("p.giveBack(a)")
    p.give_back(v["b"]); step("p.giveBack(b)")
    v["c"] = p.borrow(); step("c ← p.borrow()")
    v["c"].size = v["c"].size + 1; step("c.size ← c.size + 1")
    v["d"] = p.borrow(); step("d ← p.borrow()")
    v["d"].size = v["d"].size + 2; step("d.size ← d.size + 2")
    v["e"] = p.borrow(); step("e ← p.borrow()")
    return f"{p.created}，{v['c'].id}，{v['c'].size}，{v['a'].size}"


CORRECT = main(trace=True)
assert CORRECT == "3，2，2，3", CORRECT

CHOICES = {
    "ア": "5，3，2，1",
    "イ": "3，2，2，3",
    "ウ": "3，1，2，2",
    "エ": "3，2，3，6",
    "オ": "3，2，2，4",
}
assert main("new") == CHOICES["ア"], main("new")  # 毎回新しく生成する
assert main("fifo") == CHOICES["ウ"], main("fifo")  # 先に返却されたものから貸す
assert main("noreset") == CHOICES["エ"], main("noreset")  # 初期化しない
assert main("copy") == CHOICES["オ"], main("copy")  # 返却後の a は別のインスタンスと考える
assert [k for k, val in CHOICES.items() if val == CORRECT] == ["イ"]
assert len(set(CHOICES.values())) == len(CHOICES)
