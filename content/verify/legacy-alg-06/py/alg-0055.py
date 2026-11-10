"""
alg-0055：シーザー暗号（encrypt と decrypt）

問題の要約：
  encrypt は各英大文字を k 文字後ろへずらす。decrypt の空欄 a に入る式と、
  encrypt("ZOO", 3) の戻り値 b の組合せを選ぶ。

確かめ方：
  encrypt と decrypt を一行ずつ書き直し、空欄 a に各選択肢の式を入れる。
  条件は「a を入れた decrypt が、すべての k（0〜25）と文字列で encrypt を元に戻す」ことと
  「encrypt("ZOO", 3) が b と等しい」こと。mod は pseudo.py の mod を使う。
"""
import string
from pseudo import mod, report


def code(c):                 # "A"→0, …, "Z"→25
    return ord(c) - ord("A")


def char(n):                 # 0〜25 → 英大文字（範囲の外は誤りなのでエラーにする）
    if not (0 <= n <= 25):
        raise ValueError(f"char に範囲の外の値 {n}")
    return chr(ord("A") + n)


def encrypt(s, k):
    r = ""                                       # 文字列型: r ← ""
    for i in range(1, len(s) + 1):               # for (i を 1 から sの文字数 まで 1 ずつ増やす)
        r = r + char(mod(code(s[i - 1]) + k, 26))  # r ← r + char((code(s の i 文字目の文字) + k) mod 26)
    return r


def decrypt(s, k, a):
    r = ""                                       # 文字列型: r ← ""
    for i in range(1, len(s) + 1):               # for (i を 1 から sの文字数 まで 1 ずつ増やす)
        x = code(s[i - 1])                       # x ← code(s の i 文字目の文字)
        r = r + char(a(x, k))                    # r ← r + char(〔a〕)
    return r


A_PLUS = lambda x, k: mod(x + k, 26)           # (x + k) mod 26
A_MINUS = lambda x, k: mod(x - k + 26, 26)     # (x − k + 26) mod 26
OPTIONS = {
    "ア": (A_PLUS, "CRR"),
    "イ": (A_MINUS, "BQQ"),
    "ウ": (A_MINUS, "CRR"),
    "エ": (A_MINUS, "WLL"),
}

b_actual = encrypt("ZOO", 3)
print('encrypt("ZOO", 3) =', b_actual)

# 試す文字列：例、1文字、空、A と Z（境界）、全アルファベット
TEXTS = ["ZOO", "A", "Z", "", "AZAZ", string.ascii_uppercase]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    fails = []
    for k in range(0, 26):
        for t in TEXTS:
            try:
                back = decrypt(encrypt(t, k), k, a)
            except Exception as e:
                fails.append(f"k={k} {t!r} エラー {e}")
                continue
            if back != t:
                fails.append(f"k={k} {t!r}→{back!r}")
    a_ok = not fails
    b_ok = b == b_actual
    notes[mark] = (f"a：{'すべて元に戻る' if a_ok else '戻らない例 ' + '; '.join(fails[:2])}。"
                   f"b：{b}（実行結果 {b_actual}、{'一致' if b_ok else '不一致'}）")
    if a_ok and b_ok:
        correct.append(mark)
report(correct, notes)
