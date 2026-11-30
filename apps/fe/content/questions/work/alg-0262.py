"""
alg-0262（空白で区切った単語の並びを逆順にする。単語の中の文字の順序は保つ）のトレース表を作るプログラム。
空欄 a，b に正解（c の末尾に w を連結した文字列，r ← r の末尾に w を連結した文字列）を入れて，
関数 reverseWords を reverseWords("sky is blue") として動かし，
for の繰返しの1回ごとに，i・c・その回の処理を終えた後の w と r を，トレース表の1行として出力します
（最後の行は，for を終えた後に空欄 b の文を実行した後の状態です）。
あわせて，Python の split と join で求めた結果と一致すること，正解の組合せが一つだけであることを
assert で確かめます（print はしません）。
"""
import json
import random


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def q(x):
    """トレース表では，文字列を引用符で囲んで表す（空白が見えるように）"""
    return f"\"{x}\""


A_OPTS = {
    "w の末尾に c を連結した文字列": lambda w, c: w + c,
    "c の末尾に w を連結した文字列": lambda w, c: c + w,
}
B_OPTS = {
    "r ← w の末尾に r を連結した文字列": lambda r, w: w + r,
    "r ← r の末尾に \" \" と w をこの順に連結した文字列": lambda r, w: r + " " + w,
    "r ← r の末尾に w を連結した文字列": lambda r, w: r + w,
}
A_OK = "c の末尾に w を連結した文字列"
B_OK = "r ← r の末尾に w を連結した文字列"


def reverse_words(s, a=A_OK, b=B_OK, trace=False):
    r = ""
    w = ""
    for i in range(len(s), 0, -1):
        c = s[i - 1]  # s の i 文字目の文字（1 文字目から数える）
        if c == " ":
            r = r + w + " "
            w = ""
        else:
            w = A_OPTS[a](w, c)
        if trace:
            emit([i, q(c), q(w), q(r)])
    r = B_OPTS[b](r, w)
    if trace:
        emit(["for の後", "", q(w), q(r)])
    return r


def expected(s):
    return " ".join(reversed(s.split(" ")))


S = "sky is blue"
assert reverse_words(S, trace=True) == "blue is sky" == expected(S)

random.seed(262)
for _ in range(300):
    words = ["".join(random.choice("abcxyz") for _ in range(random.randint(1, 4))) for _ in range(random.randint(1, 5))]
    t = " ".join(words)
    assert reverse_words(t) == expected(t), t

# 解答群：a の値ごとに，b の3通りを並べた6個
CHOICES = {}
for sym, (a, b) in zip("アイウエオカ", [(a, b) for a in A_OPTS for b in B_OPTS]):
    CHOICES[sym] = (a, b)
assert CHOICES["カ"] == (A_OK, B_OK)

TESTS = [S, "a", "ab cd", "one two three", "x yz"]
ok = [k for k, (a, b) in CHOICES.items() if all(reverse_words(t, a, b) == expected(t) for t in TESTS)]
assert ok == ["カ"], ok

# 誤りの選択肢で "sky is blue" を処理した結果（解説の choiceNotes で使う）
assert reverse_words(S, "w の末尾に c を連結した文字列", B_OK) == "eulb si yks"
assert reverse_words(S, A_OK, "r ← w の末尾に r を連結した文字列") == "skyblue is "
assert reverse_words(S, A_OK, "r ← r の末尾に \" \" と w をこの順に連結した文字列") == "blue is  sky"
assert reverse_words(S, "w の末尾に c を連結した文字列", "r ← w の末尾に r を連結した文字列") == "ykseulb si "
assert reverse_words(S, "w の末尾に c を連結した文字列", "r ← r の末尾に \" \" と w をこの順に連結した文字列") == "eulb si  yks"
