"""
alg-0103（単語の数え上げ）のトレース表を作るプログラム。
関数 countWords の空欄 a に正解（inWord が false と等しい）を入れ、
countWords("  I have  a pen ") として動かします。
1文字ごとに i・c（空白は「空白」と書く）・inWord・cnt を、トレース表の1行として JSON の配列で出力します。
"""
import json


def emit(row):
    """トレース表の1行を、文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def count_words(s):
    cnt = 0
    in_word = False
    for i in range(1, len(s) + 1):
        c = s[i - 1]  # s の i 文字目（文字列は Python では0から数えるので1を引く）
        if c == " ":
            in_word = False
        elif in_word is False:  # 空欄 a（正解イ）
            cnt = cnt + 1
            in_word = True
        emit([i, "空白" if c == " " else c, "true" if in_word else "false", cnt])
    return cnt


assert count_words("  I have  a pen ") == 4  # 空欄 b
