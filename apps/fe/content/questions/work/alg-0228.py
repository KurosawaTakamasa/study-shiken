"""
alg-0228（優先度ごとのキューと，待たされた回数による優先度の引上げ）のトレース表を作るプログラム。
空欄 a に正解（q[j].peek().wait ≧ limit），空欄 b に正解（q[j − 1]）を入れて手続 main を動かし，
手続 step を1回実行するたびに，回・処理した問合せ・実行後の q[1]〜q[3] の中身（名前(待ち回数)）を，
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが正しい動きの結果と一致し，誤りの選択肢が，
よくある誤解（引上げがない，移した先の先頭に入れる，待ち回数を0に戻さない，最も上のキューへ移す，
limit を超えてから移す）から来ることを assert で確かめます（print はしません）。
"""
import json
import os
import sys
from collections import deque

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Ticket:
    def __init__(self, s):
        self.name = s
        self.wait = 0


class Queue:
    def __init__(self):
        self.items = deque()

    def enqueue(self, t):
        self.items.append(t)

    def enqueue_front(self, t):  # 誤解（移した先の先頭に入れる）の再現用
        self.items.appendleft(t)

    def dequeue(self):
        return self.items.popleft()

    def peek(self):
        return self.items[0]

    def size(self):
        return len(self.items)


def main(mode="ok", gt=False, trace=False):
    """
    mode="ok"      … プログラムどおり
    mode="nopromo" … 引上げがないと考えたとき
    mode="front"   … 移した先のキューの先頭に入れると考えたとき
    mode="noreset" … 移したときに待ち回数を0に戻さないと考えたとき
    mode="top"     … 空欄 b を q[1]（最も上のキュー）にしたとき
    gt=True        … 空欄 a を q[j].peek().wait > limit にしたとき
    """
    q = Array([Queue(), Queue(), Queue()])
    limit = 2
    out = []
    count = [0]

    def state(k):
        return "，".join(f"{t.name}({t.wait})" for t in q[k].items) or "空"

    def step():
        i = 1
        while q[i].size() == 0:
            i = i + 1
        t = q[i].dequeue()
        out.append(t.name)
        for j in range(i + 1, 4):
            if q[j].size() > 0:
                if mode == "nopromo":
                    continue
                q[j].peek().wait = q[j].peek().wait + 1
                if (q[j].peek().wait > limit) if gt else (q[j].peek().wait >= limit):
                    t2 = q[j].dequeue()
                    if mode != "noreset":
                        t2.wait = 0
                    dest = q[1] if mode == "top" else q[j - 1]
                    if mode == "front":
                        dest.enqueue_front(t2)
                    else:
                        dest.enqueue(t2)
        count[0] += 1
        if trace:
            emit([count[0], t.name, state(1), state(2), state(3)])

    q[1].enqueue(Ticket("A1"))
    q[2].enqueue(Ticket("B1"))
    q[3].enqueue(Ticket("C1"))
    step()
    q[1].enqueue(Ticket("A2"))
    q[1].enqueue(Ticket("A3"))
    step()
    q[1].enqueue(Ticket("A4"))
    step()
    q[1].enqueue(Ticket("A5"))
    while q[1].size() + q[2].size() + q[3].size() > 0:
        step()
    return "，".join(out)


CORRECT = main(trace=True)
assert CORRECT == "A1，A2，A3，B1，A4，A5，C1"

A_GE, A_GT = "q[j].peek().wait ≧ limit", "q[j].peek().wait > limit"
CHOICES = {
    "ア": (A_GT, "q[j − 1]", main(gt=True)),
    "イ": (A_GE, "q[1]", main("top")),
    "ウ": (A_GE, "q[j − 1]", main("nopromo")),
    "エ": (A_GE, "q[j − 1]", main("front")),
    "オ": (A_GE, "q[j − 1]", main("noreset")),
    "カ": (A_GE, "q[j − 1]", "A1，A2，A3，B1，A4，A5，C1"),
}
assert CHOICES["ア"][2] == "A1，A2，A3，A4，B1，A5，C1"
assert CHOICES["イ"][2] == "A1，A2，A3，B1，C1，A4，A5"
assert CHOICES["ウ"][2] == "A1，A2，A3，A4，A5，B1，C1"
assert CHOICES["エ"][2] == "A1，A2，B1，A3，C1，A4，A5"
assert CHOICES["オ"][2] == "A1，A2，A3，B1，A4，C1，A5"
# 出力の順序はどれも異なる
assert len({v[2] for v in CHOICES.values()}) == len(CHOICES)
# 「limit に達したら一つ上のキューの末尾へ移し，待ち回数を0に戻す」に合うのは カ だけ
assert [k for k, (a, b, o) in CHOICES.items() if a == A_GE and b == "q[j − 1]" and o == CORRECT] == ["カ"]
