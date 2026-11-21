"""
alg-0232（四つの数で表したアドレスを32ビットの整数にまとめ，先頭の何ビットかを取り出す）のトレース表を作るプログラム。
空欄 a，b に正解（v × 256 + part[i]　と　(v ÷ w の商) × w）を入れて，問題文の(1)〜(3)の6個のアドレスについて，
toNumber の戻り値・v ÷ w の商・prefix(v, 26) の戻り値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，ビット演算で先頭の p ビットを比べた結果と一致し，
誤りの選択肢が，それぞれのよくある間違いから出てくる判定であることを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div, mod


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_OK = "v × 256 + part[i]"
A_ADD = "v + part[i]"
B_OK = "(v ÷ w の商) × w"
B_MOD = "v mod w"


def to_number(values, a):
    part = Array(values)
    v = 0
    for i in range(1, 5):
        v = v * 256 + part[i] if a == A_OK else v + part[i]
    return v


def prefix(v, p, b):
    w = 2 ** (32 - p)
    return div(v, w) * w if b == B_OK else mod(v, w)


def same_network(a1, a2, p, a, b):
    return prefix(to_number(a1, a), p, b) == prefix(to_number(a2, a), p, b)


def expected(a1, a2, p):
    """確かめ用の別の方法：ビットの並びを文字列にして，先頭の p 文字を比べる"""
    def bits(x):
        return "".join(format(n, "08b") for n in x)
    return bits(a1)[:p] == bits(a2)[:p]


PAIRS = {
    "(1)": ([10, 1, 2, 70], [10, 1, 2, 100]),
    "(2)": ([10, 1, 2, 60], [10, 1, 2, 70]),
    "(3)": ([10, 1, 2, 5], [10, 1, 3, 5]),
}
P = 26


def judge(a, b):
    """(1)〜(3)のうち sameNetwork が true になるものを，「(1)，(2)」の形で返す"""
    hit = [k for k, (x, y) in PAIRS.items() if same_network(x, y, P, a, b)]
    return "，".join(hit) if hit else "なし"


# トレース表：6個のアドレスそれぞれの値
for k, (x, y) in PAIRS.items():
    for addr in (x, y):
        v = to_number(addr, A_OK)
        w = 2 ** (32 - P)
        emit([k, ".".join(map(str, addr)), v, div(v, w), prefix(v, P, B_OK)])

assert judge(A_OK, B_OK) == "(1)"

CHOICES = {
    "ア": (A_OK, B_MOD, "(3)"),
    "イ": (A_ADD, B_OK, "(1)，(2)，(3)"),
    "ウ": (A_OK, B_OK, "(1)，(2)"),
    "エ": (A_OK, B_OK, "(1)"),
    "オ": (A_OK, B_OK, "(1)，(3)"),
}
# 誤りの選択肢の判定が，それぞれの間違いから出てくることを確かめる
assert judge(A_OK, B_MOD) == CHOICES["ア"][2]  # 剰余を使って下位のビットを残した
assert judge(A_ADD, B_OK) == CHOICES["イ"][2]  # 256 を掛けずに足しただけ
# ウ：8ビットの区切り（先頭24ビット）でしか比べないと考えた
assert "，".join(k for k, (x, y) in PAIRS.items() if expected(x, y, 24)) == CHOICES["ウ"][2]
# オ：先頭の3個の数が同じなら同じネットワークで，(3) は 4 番目の数が同じなので同じと考えた（最後の数だけを比べる誤り）
assert "，".join(k for k, (x, y) in PAIRS.items() if div(x[3], 64) == div(y[3], 64)) == CHOICES["オ"][2]


def program_ok(a, b):
    rnd = random.Random(232)
    for _ in range(3000):
        x = [rnd.randint(0, 255) for _ in range(4)]
        y = list(x)
        # 先頭の何ビットかが同じになりやすいように，一部の数だけを変える
        j = rnd.randint(0, 3)
        y[j] = rnd.randint(0, 255)
        p = rnd.randint(1, 31)
        if same_network(x, y, p, a, b) != expected(x, y, p):
            return False
        # prefix は「先頭の p ビットだけを残した値」を返すこと
        v = to_number(x, a)
        if prefix(v, p, b) != (v >> (32 - p)) << (32 - p):
            return False
    return True


ok = [k for k, (a, b, c) in CHOICES.items() if program_ok(a, b) and judge(a, b) == c]
assert ok == ["エ"], ok
