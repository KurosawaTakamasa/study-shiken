"""
alg-0238（複数のハッシュ関数とビットの配列による「登録されているか」の判定）のトレース表を作るプログラム。
送信元の番号 35，70，100，201 を add で登録し，その後，登録していない番号 17，52，69，98，116，140 を
mightContain で判定します。add と mightContain を1回呼ぶたびに，x・h1(x)・h2(x)・bits の値・結果を
トレース表の1行として出力します。
あわせて，解答群のうち正解だけが「空欄 a の式が問題文の判定の決まりに合い，b の番号の組が実際の結果と一致する」
ことと，誤りの選択肢がよくある間違い（一つでも true なら「ある」とする，一つのハッシュ関数だけで判定する，
登録していない値には必ず false を返すと考える）から来ることを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def tf(b):
    return "true" if b else "false"


M = 16


def h1(x):
    return mod(x, M) + 1


def h2(x):
    return mod(div(x, M), M) + 1


# 空欄 a の候補（判定の式）
A_AND = "bits[h1(x)] and bits[h2(x)]"
A_OR = "bits[h1(x)] or bits[h2(x)]"
A_H1 = "bits[h1(x)]"
A_H2 = "bits[h2(x)]"


def judge(bits, x, a_text):
    p, q = bits[h1(x)], bits[h2(x)]
    return {A_AND: p and q, A_OR: p or q, A_H1: p, A_H2: q}[a_text]


REGISTERED = [35, 70, 100, 201]
CANDIDATES = [17, 52, 69, 98, 116, 140]


def run(a_text, trace=False):
    bits = Array([False] * M)
    for x in REGISTERED:
        bits[h1(x)] = True
        bits[h2(x)] = True
        if trace:
            emit(["add", x, h1(x), h2(x), "true にする", "true にする", "−"])
    hits = []
    for x in CANDIDATES:
        r = judge(bits, x, a_text)
        if trace:
            emit(["mightContain", x, h1(x), h2(x), tf(bits[h1(x)]), tf(bits[h2(x)]), tf(r)])
        if r:
            hits.append(x)
    # 登録した値は，どの式でも必ず true になる（登録した値を「ない」と答えることはない）
    for x in REGISTERED:
        assert judge(bits, x, a_text)
    return "，".join(str(v) for v in hits) if hits else "なし"


CORRECT = run(A_AND, trace=True)
assert CORRECT == "52，98"
assert not set(REGISTERED) & set(CANDIDATES)

CHOICES = {
    "ア": (A_AND, "なし"),
    "イ": (A_AND, "52，98"),
    "ウ": (A_OR, "52，69，98，116，140"),
    "エ": (A_H1, "52，98，116，140"),
    "オ": (A_H2, "52，69，98"),
}
# 誤りの選択肢の b は，その a の式で判定したときの結果（ア は，誤判定が起きないと考えたとき）
assert run(A_OR) == CHOICES["ウ"][1]
assert run(A_H1) == CHOICES["エ"][1]
assert run(A_H2) == CHOICES["オ"][1]
# 問題文の決まり（全ての位置が true のときだけ「あるかもしれない」）に合う式は A_AND だけ。
# そのうち b が実際の結果と一致するのは「イ」だけ
ok = [k for k, (a_text, b) in CHOICES.items() if a_text == A_AND and run(a_text) == b]
assert ok == ["イ"]
