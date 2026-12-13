"""
alg-0283（二つのキューでスタックを実現する。追加のたびに中身を移し替える）のトレース表を作るプログラム。
空欄 a に正解（q の末尾 に x を追加する）を入れて，push(2)，push(5)，push(7)，pop()，push(4)，pop()，push(8) を
順に実行し，操作ごとの「操作・pop の戻り値・q の内容（先頭から）」をトレース表の1行として出力します。
あわせて，解答群の5つの選択肢が，それぞれ次の考え方から出る答えであることを assert で確かめます。
  ア：a を buf にしたときの実際の動き（先に入れたものから出る）
  イ：a を buf にして，さらに q を末尾から読んだ
  ウ：q を末尾から読んだ
  エ：キューからキューへ移し替えると，古い要素の並びが逆になると考えた
  オ：正解
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

A_Q = "qの末尾 に x を追加する"
A_BUF = "bufの末尾 に x を追加する"


class TwoQueueStack:
    """擬似言語の push・pop を書き直したもの。q が本体のキュー，buf が作業用のキュー"""

    def __init__(self, a):
        self.q = Array([])
        self.buf = Array([])
        self.a = a

    def push(self, x):
        while self.q.length > 0:
            self.buf.append(self.q[1])
            self.q.remove_first()
        if self.a == A_Q:
            self.q.append(x)
        else:
            self.buf.append(x)
        while self.buf.length > 0:
            self.q.append(self.buf[1])
            self.buf.remove_first()

    def pop(self):
        x = self.q[1]
        self.q.remove_first()
        return x


OPS = [("push", 2), ("push", 5), ("push", 7), ("pop", None), ("push", 4), ("pop", None), ("push", 8)]


def run(a, trace=False):
    """OPS を順に実行し，（pop の戻り値の並び，最後の q の内容）を返す"""
    s = TwoQueueStack(a)
    popped = []
    for op, x in OPS:
        if op == "push":
            s.push(x)
            row = [f"push({x})", "−", "，".join(str(v) for v in s.q)]
        else:
            r = s.pop()
            popped.append(r)
            row = ["pop()", str(r), "，".join(str(v) for v in s.q)]
        if trace:
            print(json.dumps(row, ensure_ascii=False))
    return popped, s.q.to_list()


def reversing_model():
    """誤った考え方：push で古い要素を移し替えると，その並びが逆になると考える（スタックに移すときの動きと混同）"""
    q, popped = [], []
    for op, x in OPS:
        if op == "push":
            q = [x] + q[::-1]
        else:
            popped.append(q.pop(0))
    return popped, q


# 正解（オ）
popped, final = run(A_Q, trace=True)
assert (popped, final) == ([7, 4], [8, 5, 2])

# ア：a を buf にしたときの実際の動き
popped_buf, final_buf = run(A_BUF)
assert (popped_buf, final_buf) == ([2, 5], [7, 4, 8])
# イ：それを末尾から読んだ
assert final_buf[::-1] == [8, 4, 7]
# ウ：正解の q を末尾から読んだ
assert final[::-1] == [2, 5, 8]
# エ：移し替えで古い要素の並びが逆になると考えた
assert reversing_model() == ([7, 4], [8, 2, 5])

CHOICES = {
    "ア": (A_BUF, [2, 5], [7, 4, 8]),
    "イ": (A_BUF, [2, 5], [8, 4, 7]),
    "ウ": (A_Q, [7, 4], [2, 5, 8]),
    "エ": (A_Q, [7, 4], [8, 2, 5]),
    "オ": (A_Q, [7, 4], [8, 5, 2]),
}
# a が正しく（スタックとして動く），b・c が実行の結果と合う選択肢はオだけ
ok = [k for k, (a, b, c) in CHOICES.items() if a == A_Q and run(a) == (b, c)]
assert ok == ["オ"]
