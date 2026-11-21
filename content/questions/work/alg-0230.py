"""
alg-0230（波括弧で囲んだ名前を，対応する値に置き換える文章の差込み）のトレース表を作るプログラム。
空欄 a，b に正解（inName ← false　と　"{" + key + "}"）を入れて，問題文の具体例で関数 fill を動かし，
ひな形の文字を1文字調べるたびに，i・c・inName・key・result を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，問題文の決まりどおりに置き換えた結果と一致し，
誤りの選択肢が，それぞれのよくある間違いから出てくる文字列であることを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import random
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_FALSE = "inName ← false"
A_TRUE = "inName ← true"
B_KEEP = '"{" + key + "}"'
B_EMPTY = '""'


def find(names, key):
    """配列 names の中で key と等しい要素の要素番号を返す。ないときは 0"""
    for k in range(1, names.length + 1):
        if names[k] == key:
            return k
    return 0


def fill(tpl, name_list, value_list, a, b, trace=False):
    """問題のプログラムを，空欄 a，b を差し替えられるようにして動かす"""
    names, values = Array(name_list), Array(value_list)
    result = ""
    key = ""
    in_name = False
    for i in range(1, len(tpl) + 1):
        c = tpl[i - 1]
        if c == "{":
            in_name = True
            key = ""
        elif c == "}":
            in_name = False if a == A_FALSE else True
            k = find(names, key)
            if k == 0:
                result = result + (("{" + key + "}") if b == B_KEEP else "")
            else:
                result = result + values[k]
        elif in_name:
            key = key + c
        else:
            result = result + c
        if trace:
            emit([i, c, "true" if in_name else "false", f'"{key}"', f'"{result}"'])
    return result


def expected(tpl, name_list, value_list):
    """確かめ用の別の方法：正規表現で {名前} を探し，見つかった名前だけを値に置き換える"""
    table = dict(zip(name_list, value_list))
    return re.sub(r"\{([^{}]*)\}", lambda m: table.get(m.group(1), m.group(0)), tpl)


TPL = "{name}様，{day}は{room}です。"
NAMES = ["name", "day"]
VALUES = ["B", "10日"]

CORRECT = fill(TPL, NAMES, VALUES, A_FALSE, B_KEEP, trace=True)
assert CORRECT == "B様，10日は{room}です。" == expected(TPL, NAMES, VALUES)

CHOICES = {
    "ア": (A_FALSE, B_EMPTY, "B様，10日はです。"),
    "イ": (A_FALSE, B_KEEP, "B様，10日は{room}です。"),
    "ウ": (A_FALSE, B_KEEP, "{B}様，{10日}は{room}です。"),
    "エ": (A_TRUE, B_KEEP, "B10日{room}"),
    "オ": (A_TRUE, B_EMPTY, "B10日"),
}
# 誤りの選択肢の文字列が，それぞれの間違いから出てくることを確かめる
assert fill(TPL, NAMES, VALUES, A_FALSE, B_EMPTY) == CHOICES["ア"][2]  # 見つからない名前を空の文字列にした
assert expected(TPL, NAMES, ["{B}", "{10日}"]) == CHOICES["ウ"][2]  # 置き換えた値の前後に波括弧を残した
assert fill(TPL, NAMES, VALUES, A_TRUE, B_KEEP) == CHOICES["エ"][2]  # 名前の後ろの文字を落とした
assert fill(TPL, NAMES, VALUES, A_TRUE, B_EMPTY) == CHOICES["オ"][2]


def program_ok(a, b):
    """波括弧が正しく対になったいろいろなひな形で，決まりどおりの結果になるか"""
    rnd = random.Random(230)
    names, values = ["x", "yz"], ["P", "QR"]
    parts = ["a", "b", "，", "{x}", "{yz}", "{w}", "{}"]
    cases = ["".join(t) for n in range(0, 4) for t in itertools.product(parts, repeat=n)]
    cases += ["".join(rnd.choice(parts) for _ in range(rnd.randint(1, 8))) for _ in range(300)]
    return all(fill(t, names, values, a, b) == expected(t, names, values) for t in cases)


ok = [k for k, (a, b, c) in CHOICES.items() if program_ok(a, b) and fill(TPL, NAMES, VALUES, a, b) == c]
assert ok == ["イ"], ok
