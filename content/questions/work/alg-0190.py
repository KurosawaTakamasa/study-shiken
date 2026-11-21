"""
alg-0190（削除した印を残す線形探査法のハッシュ表：貸しロッカーの管理）のトレース表を作るプログラム。
手続 test の中の操作（add・remove・find）を1回実行するたびに，
操作・調べた要素番号の並び・結果・操作の後の table を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，問題文どおりの動きの結果と一致し，
誤りの選択肢が，よくある読み違えをしたときの結果であることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

EMPTY = 0  # 空き
DELETED = -1  # 削除済み


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def show(table):
    """table を擬似言語の書き方（負の数は全角の −）で表す"""
    return "{" + ", ".join(str(v).replace("-", "−") for v in table) + "}"


class Lockers:
    """
    擬似言語のプログラムを，そのまま書き直したもの。次の引数で，読み違えたときの動きにできる。
      delete_to_empty … remove で「削除済み」にせず「空き」に戻す
      stop_at_deleted … find が「削除済み」の要素でも探索をやめる
      reuse           … "first"：最初に見つけた削除済みを使う（正しい動き），
                        "none"：削除済みを使わず空きに入れる，"last"：最後に見つけた削除済みを使う
    """

    def __init__(self, n, delete_to_empty=False, stop_at_deleted=False, reuse="first"):
        self.table = Array([EMPTY] * n)
        self.delete_to_empty = delete_to_empty
        self.stop_at_deleted = stop_at_deleted
        self.reuse = reuse
        self.visited = []  # 直前の操作で調べた要素番号

    def find(self, x):
        table = self.table
        n = table.length
        i = (x % n) + 1
        self.visited = []
        while True:
            self.visited.append(i)
            if table[i] == EMPTY:
                return 0
            if self.stop_at_deleted and table[i] == DELETED:
                return 0
            if table[i] == x:
                return i
            i = (i % n) + 1

    def add(self, x):
        table = self.table
        n = table.length
        i = (x % n) + 1
        pos = 0
        self.visited = []
        while True:
            self.visited.append(i)
            if table[i] == EMPTY:
                break
            if table[i] == x:
                return 0
            if table[i] == DELETED:
                if self.reuse == "first" and pos == 0:
                    pos = i
                elif self.reuse == "last":
                    pos = i
            i = (i % n) + 1
        if pos == 0:
            pos = i
        table[pos] = x
        return pos

    def remove(self, x):
        i = self.find(x)
        if i > 0:
            self.table[i] = EMPTY if self.delete_to_empty else DELETED
        return i


def test(trace=False, **kwargs):
    """手続 test。戻り値は（最後の find の前の table，最後の find(14) で調べた要素の数）"""
    lk = Lockers(8, **kwargs)
    steps = [("add", 21), ("add", 13), ("add", 37), ("add", 30), ("add", 14),
             ("remove", 13), ("remove", 30), ("add", 45)]
    for op, x in steps:
        r = getattr(lk, op)(x)
        if trace:
            if op == "add":
                result = f"ロッカー {r} に登録"
            else:
                result = f"ロッカー {r} を削除済みにする"
            emit([f"{op}({x})", "，".join(str(v) for v in lk.visited), result, show(lk.table)])
    final = show(lk.table)
    r = lk.find(14)
    if trace:
        emit(["find(14)", "，".join(str(v) for v in lk.visited), f"戻り値 {r}", show(lk.table)])
    return final, len(lk.visited)


CORRECT = test(trace=True)
assert CORRECT == ("{−1, 14, 0, 0, 0, 21, 45, 37}", 4)

CHOICES = {
    "ア": ("{−1, 14, 0, 0, 0, 21, 45, 37}", 3),
    "イ": ("{−1, 14, 0, 0, 0, 21, 45, 37}", 4),
    "ウ": ("{−1, 14, 45, 0, 0, 21, −1, 37}", 4),
    "エ": ("{30, 14, 0, 0, 0, 21, 45, 37}", 4),
    "オ": ("{45, 14, 0, 0, 0, 21, −1, 37}", 4),
}
# 誤りの選択肢は，読み違えたときの結果
# ア：表は正しいが，最後の find(14) だけ「削除済み」で探索をやめると考えた（ロッカー 7，8，1 の3個で終わる）
lk = Lockers(8, stop_at_deleted=True)
lk.table = Array([-1, 14, 0, 0, 0, 21, 45, 37])
assert lk.find(14) == 0 and len(lk.visited) == 3
assert test(reuse="none") == CHOICES["ウ"]  # 削除済みを使わず，次の空きに入れた
# エ：削除で「空き」に戻した（remove(30) がロッカー 7 の空きで探索をやめ，30 を見つけられずに残る）
assert test(delete_to_empty=True) == CHOICES["エ"]
# エ：find が「削除済み」でも探索をやめる（同じく remove(30) が 30 を見つけられない）
assert test(stop_at_deleted=True) == CHOICES["エ"]
assert test(reuse="last") == CHOICES["オ"]  # 最後に見つけた削除済みを使った
# 正解と一致する選択肢は一つだけ
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["イ"]
