"""
alg-0278（二つの文字列が，同じ文字を並べ替えたものかどうかの判定：文字ごとの個数の表）のトレース表を作るプログラム。
空欄 a，b に正解（cnt[code(t[i])] ← cnt[code(t[i])] − 1，cnt[i] ≠ 0）を入れて，
s ＝ "stale"，t ＝ "least" で関数 isAnagram を動かし，文字を1つ処理するたびに，
処理した文字と，関係する5文字（a，e，l，s，t）の cnt の値を，トレース表の1行として出力します。
あわせて，解答群のうち正解（ア）の組合せだけが，でたらめに作った文字列の全てで
「並べ替えて比べた結果」の見本と一致することを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def code(ch):
    """英小文字 a〜z を 1〜26 にする"""
    return ord(ch) - ord("a") + 1


A = {
    "cnt[code(t[i])] ← cnt[code(t[i])] − 1": -1,
    "cnt[code(t[i])] ← cnt[code(t[i])] + 1": +1,
}
B = {
    "cnt[i] ≠ 0": lambda c: c != 0,
    "cnt[i] > 0": lambda c: c > 0,
    "cnt[i] < 0": lambda c: c < 0,
}
SHOW = "aelst"


def is_anagram(s_str, t_str, a, b, trace=False):
    s, t = Array(s_str), Array(t_str)
    cnt = Array.of_length(26, 0)

    def row(label):
        emit([label] + [str(cnt[code(c)]).replace("-", "−") for c in SHOW])

    for i in range(1, s.length + 1):
        cnt[code(s[i])] = cnt[code(s[i])] + 1
        if trace:
            row(f"s[{i}] ＝ \"{s[i]}\"")
    for i in range(1, t.length + 1):
        cnt[code(t[i])] = cnt[code(t[i])] + A[a]
        if trace:
            row(f"t[{i}] ＝ \"{t[i]}\"")
    for i in range(1, 27):
        if B[b](cnt[i]):
            return False
    return True


CA, CB = "cnt[code(t[i])] ← cnt[code(t[i])] − 1", "cnt[i] ≠ 0"
assert is_anagram("stale", "least", CA, CB, trace=True) is True

rnd = random.Random(278)
TESTS = [("stale", "least"), ("ab", "abb"), ("abb", "ab"), ("aab", "abb"), ("", ""), ("a", "")]
for _ in range(3000):
    TESTS.append(("".join(rnd.choice("abc") for _ in range(rnd.randint(0, 5))),
                  "".join(rnd.choice("abc") for _ in range(rnd.randint(0, 5)))))


def ok(a, b):
    return all(is_anagram(s, t, a, b) == (sorted(s) == sorted(t)) for s, t in TESTS)


AS, BS = list(A), list(B)
CHOICES = {
    "ア": (AS[0], BS[0]), "イ": (AS[0], BS[1]), "ウ": (AS[0], BS[2]),
    "エ": (AS[1], BS[0]), "オ": (AS[1], BS[1]), "カ": (AS[1], BS[2]),
}
assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
# 誤りの選択肢の反例（choiceNotes の根拠）
assert is_anagram("ab", "abb", *CHOICES["イ"]) is True     # t にだけ余分な文字があっても true
assert is_anagram("abb", "ab", *CHOICES["ウ"]) is True     # s にだけ余分な文字があっても true
assert is_anagram("stale", "least", *CHOICES["エ"]) is False  # 並べ替えたものでも false
assert is_anagram("stale", "least", *CHOICES["オ"]) is False
assert is_anagram("ab", "cd", *CHOICES["カ"]) is True      # 負にならないので，いつも true
