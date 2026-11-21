"""
alg-0226（内容が同じかどうかの比較と，同じインスタンスかどうかの比較：名簿の重複の登録）のトレース表を作るプログラム。
空欄 a に正解（roster[k].same(v)）を入れて手続 main を動かし，文を1つ実行するたびに，
実行した文・register の戻り値・名簿に並ぶ会員番号を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，正しい動きの結果と一致し，
誤りの選択肢が，よくある誤解から来ることを assert で確かめます（print はしません）。
"""
import copy
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Visitor:
    def __init__(self, n, s):
        self.no = n
        self.name = s

    def same(self, other):
        return self.no == other.no


def make_register(roster, how, store_copy=False):
    """
    how="same" … 空欄 a が roster[k].same(v)（会員番号が等しいか）
    how="ref"  … 空欄 a が roster[k] = v（同じインスタンスを指すか）
    how="none" … どれも別のものと数える（重複を見つけない）
    store_copy=True は「名簿には登録した時点の値の写しが入る」と誤解したとき
    """

    def register(v):
        for k in range(1, roster.length + 1):
            if how == "same" and roster[k].same(v):
                return False
            if how == "ref" and roster[k] is v:
                return False
        roster.append(copy.copy(v) if store_copy else v)
        return True

    return register


def main(how, store_copy=False, trace=False):
    roster = Array([])
    register = make_register(roster, how, store_copy)
    v1 = Visitor(101, "A")
    v2 = Visitor(102, "B")
    v3 = v1
    v4 = Visitor(101, "A")

    def nos():
        return "{" + "，".join(str(x.no) for x in roster) + "}"

    def reg(name, v):
        r = register(v)
        if trace:
            emit([f"register({name})", "true" if r else "false", nos()])

    reg("v1", v1)
    reg("v2", v2)
    reg("v3", v3)
    reg("v4", v4)
    v3.no = 103
    if trace:
        emit(["v3.no ← 103", "−", nos()])
    v5 = Visitor(103, "C")
    reg("v5", v5)
    reg("v4", v4)
    return (roster.length, "，".join(str(x.no) for x in roster))


CORRECT = main("same", trace=True)
assert CORRECT == (3, "103，102，101")

A_REF, A_SAME = "roster[k] = v", "roster[k].same(v)"
CHOICES = {
    "ア": (A_SAME, 3, "103，102，101"),
    "イ": (A_SAME, 3, "101，102，103"),
    "ウ": (A_REF, 3, "103，102，101"),
    "エ": (A_REF, 4, "103，102，101，103"),
    "オ": (A_REF, 6, "103，102，103，101，103，101"),
}
# エ：参照の比較にしたときの正しい結果（会員番号の重複を防げない）
assert main("ref") == CHOICES["エ"][1:]
# イ：名簿に写しが入ると誤解したときの結果
assert main("same", store_copy=True) == CHOICES["イ"][1:]
# オ：どれも別のものと数えたときの結果
assert main("none") == CHOICES["オ"][1:]
# ウ：参照の比較なのに，内容が同じなら等しいと考えた（結果は same のときと同じになってしまう）
assert CHOICES["ウ"][1:] == main("same")
# 空欄 a は「会員番号が等しい来場者が既にいれば登録しない」ので same。正解は一つだけ
assert [k for k, (a, n, s) in CHOICES.items() if a == A_SAME and (n, s) == CORRECT] == ["ア"]
assert len(set(CHOICES.values())) == len(CHOICES)
