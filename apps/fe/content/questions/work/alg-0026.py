"""
alg-0026 のトレース表を作るプログラム（作成役の確かめ用）。
関数 isPalindrome の空欄に正解（a：left ＜ right，b：right − 1）を入れて，
問題文の例 level・abba・abca を動かし，繰返しの条件を調べるたびの left・right・比べる文字・結果を
1行の JSON の配列で出力する。
"""
import json
from pseudo import Array


def run(word):
    s = Array(list(word))
    left, right = 1, s.length
    while True:
        if not (left < right):  # 空欄 a の正解
            print(json.dumps([word, str(left), str(right), "－", "－", "繰返しを終わる → true"], ensure_ascii=False))
            return True
        same = s[left] == s[right]
        print(json.dumps([word, str(left), str(right), s[left], s[right],
                          "等しい" if same else "等しくない → false"], ensure_ascii=False))
        if not same:
            return False
        left = left + 1
        right = right - 1  # 空欄 b の正解


assert run("level") is True
assert run("abba") is True
assert run("abca") is False
