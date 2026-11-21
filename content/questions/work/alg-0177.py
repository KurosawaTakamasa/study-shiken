"""
alg-0177（生成のたびに大域の連番を進める整理券クラス）のトレース表を作るプログラム。
手続 main を1文ずつ動かし，文を実行した直後の a.no，b.no，c.no，d.no，nextNo を，トレース表の1行として出力します。
あわせて，誤りの選択肢が，それぞれの取り違え（代入でも番号が進む／変数に入れない生成は番号を使わない／
代入した変数が代入元の変数に連動する）から出てくる値であること，正解の選択肢がただ一つであることを
assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class World:
    """大域変数 nextNo を持つ入れ物（取り違えごとに動かし直すので，Python の大域変数にはしない）"""

    def __init__(self):
        self.next_no = 1


class Ticket:
    def __init__(self, w):
        # コンストラクタ：nextNo の値を no に覚えてから，nextNo を 1 進める
        self.no = w.next_no
        w.next_no = w.next_no + 1


def show(t):
    return "−" if t is None else t.no


def main(assign_makes_new=False, unused_consumes=True, alias_follows=False, trace=False):
    """
    @param assign_makes_new True は「変数の代入でも新しい整理券が作られ，番号が進む」という取り違え
    @param unused_consumes False は「変数に入れなかった生成は番号を使わない」という取り違え
    @param alias_follows True は「c ← a のあと，a に別の整理券を入れると c も同じものを指す」という取り違え
    """
    w = World()
    v = {"a": None, "b": None, "c": None, "d": None}
    follow = {}  # alias_follows のときに使う「どの変数に連動するか」

    def row(stmt):
        if trace:
            emit([stmt, show(v["a"]), show(v["b"]), show(v["c"]), show(v["d"]), w.next_no])

    def new(name, stmt):
        v[name] = Ticket(w)
        for k, src in follow.items():
            if src == name:
                v[k] = v[name]
        row(stmt)

    def assign(dst, src, stmt):
        if assign_makes_new:
            v[dst] = Ticket(w)
        else:
            v[dst] = v[src]
            if alias_follows:
                follow[dst] = src
        row(stmt)

    new("a", "Ticket: a ← Ticket()")
    new("b", "Ticket: b ← Ticket()")
    assign("c", "a", "Ticket: c ← a")
    if unused_consumes:
        Ticket(w)
    row("Ticket()")
    new("a", "a ← Ticket()")
    assign("d", "b", "Ticket: d ← b")
    new("b", "b ← Ticket()")
    return "，".join(str(x) for x in [v["a"].no, v["b"].no, v["c"].no, v["d"].no, w.next_no])


CORRECT = main(trace=True)
assert CORRECT == "4，5，1，2，6"

CHOICES = {
    "ア": "4，5，1，2，6",
    "イ": "3，4，1，2，5",
    "ウ": "4，5，4，5，6",
    "エ": "5，7，3，6，8",
}
assert main(unused_consumes=False) == CHOICES["イ"]  # 変数に入れない生成は番号を使わない，と考えた
assert main(alias_follows=True) == CHOICES["ウ"]  # c は a に，d は b に連動する，と考えた
assert main(assign_makes_new=True) == CHOICES["エ"]  # 代入でも番号が進む，と考えた
assert len(set(CHOICES.values())) == len(CHOICES)
assert [k for k, val in CHOICES.items() if val == CORRECT] == ["ア"]
