"""
alg-0235（二人の手札をキューで表したカードゲーム）のトレース表を作るプログラム。
空欄 a，b に正解（cq, cp と cp < cq）を入れて関数 play を動かし，1回の勝負が終わるたびに，
n・取り出したカード cp，cq・勝負の結果・p と q の手札（先頭から順）を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが正しい動きと一致すること，誤りの選択肢の値がどの誤解から来るかを
assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Queue:
    """問題文のクラス Queue。中身は要素番号が1から始まる配列で表す。"""

    def __init__(self, values=()):
        self.items = Array(list(values))

    def enqueue(self, v):
        self.items.append(v)

    def dequeue(self):
        return self.items.remove_first()

    def push_front(self, v):
        """誤解の再現用：取り出したカードを先頭に戻す（スタックのように扱う）"""
        self.items = Array([v] + self.items.to_list())

    def size(self):
        return self.items.length

    def show(self):
        return "，".join(str(v) for v in self.items) if self.items.length > 0 else "（空）"


P0 = [5, 3, 4, 1]
Q0 = [2, 4, 6, 7]
LIMIT = 10


def play(a_blank, b_blank, mode="normal", trace=False):
    """
    a_blank："cq, cp"（正解）か "cp, cq"
    b_blank："cp < cq"（正解）か "cp ≦ cq"
    mode："normal"，"back"＝同じ値のときに両方を元の手札の末尾に戻す，"stack"＝勝った側の先頭に戻す
    戻り値：(n, q の手札の並び)
    """
    p, q = Queue(P0), Queue(Q0)
    n = 0

    def add(w, x, y):
        if mode == "stack":
            # 先頭に戻す：後で取り出すときに x，y の順になるよう，y を先に戻す
            w.push_front(y)
            w.push_front(x)
        else:
            w.enqueue(x)
            w.enqueue(y)

    while p.size() > 0 and q.size() > 0 and n < LIMIT:
        cp = p.dequeue()
        cq = q.dequeue()
        n += 1
        if cp > cq:
            add(p, cp, cq)
            result = "p の勝ち"
        elif (cp < cq) if b_blank == "cp < cq" else (cp <= cq):
            if a_blank == "cq, cp":
                add(q, cq, cp)
            else:
                add(q, cp, cq)
            result = "q の勝ち" if cp < cq else "同じ値（q に加える）"
        else:
            result = "同じ値"
            if mode == "back":
                p.enqueue(cp)
                q.enqueue(cq)
        if trace:
            emit([n, cp, cq, result, p.show(), q.show()])
    return n, q.show()


CORRECT = play("cq, cp", "cp < cq", trace=True)
assert CORRECT == (8, "7，1，3，2，6，5")

CHOICES = {
    "ア": ("cp, cq", "cp < cq", 10, "2，4，3，6，4，7"),
    "イ": ("cq, cp", "cp ≦ cq", 8, "7，1，3，2，6，5，4，4"),
    "ウ": ("cq, cp", "cp < cq", 8, "6，1，4，3，2，4，5，7"),
    "エ": ("cq, cp", "cp < cq", 8, "7，1，3，2，6，5"),
    "オ": ("cq, cp", "cp < cq", 9, "1，3，2，6，5，4，7，4"),
}
# 誤りの選択肢の c，d は，それぞれ次の誤解のときの値
assert play("cp, cq", "cp < cq") == CHOICES["ア"][2:]          # 負けた側のカードを先に加える（回数の上限で終わる）
assert play("cq, cp", "cp ≦ cq") == CHOICES["イ"][2:]          # 同じ値のときに q の手札に加える
assert play("cq, cp", "cp < cq", mode="back") == CHOICES["オ"][2:]   # 同じ値のときに両方を元の手札に戻す
assert play("cq, cp", "cp < cq", mode="stack") == CHOICES["ウ"][2:]  # 取り出したカードを先頭に戻す
# 空欄の正しい組合せと，正しい c，d をもつ選択肢は「エ」だけ
ok = [k for k, (a, b, c, d) in CHOICES.items() if (a, b) == ("cq, cp", "cp < cq") and (c, d) == CORRECT]
assert ok == ["エ"], ok
# 正しいプログラムでは，誤りの選択肢の空欄の組合せのどれも，問題文どおりの結果にならない
for k, (a, b, c, d) in CHOICES.items():
    if (a, b) != ("cq, cp", "cp < cq"):
        assert play(a, b) != CORRECT, k
