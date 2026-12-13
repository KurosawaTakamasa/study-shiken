"""
alg-0310（数字の文字列に，下の桁から3桁ごとの区切りのコンマを入れる）のトレース表を作るプログラム。
空欄 a，b に正解（(n − i) mod 3 = 0，i < n）を入れた関数 addComma を addComma("1234567") として動かし，
1文字を連結するたびに，i・s の i 文字目の文字・n − i・コンマを連結したかどうか・r を，トレース表の1行として出力します。
あわせて，1〜10 桁のいろいろな数字の文字列で，正解の組合せだけが
3桁ごとの区切りを正しく入れることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_I = "i mod 3 = 0"
A_REST = "(n − i) mod 3 = 0"
A_REST1 = "(n − i + 1) mod 3 = 0"
B_GT1 = "i > 1"
B_LTN = "i < n"


def add_comma(s, a=A_REST, b=B_LTN, trace=False):
    r = ""
    n = len(s)
    for i in range(1, n + 1):
        r = r + s[i - 1]
        if a == A_I:
            cond_a = i % 3 == 0
        elif a == A_REST:
            cond_a = (n - i) % 3 == 0
        else:
            cond_a = (n - i + 1) % 3 == 0
        cond_b = i > 1 if b == B_GT1 else i < n
        if cond_a and cond_b:
            r = r + ","
        if trace:
            emit([i, s[i - 1], n - i, "する" if cond_a and cond_b else "しない", r])
    return r


def spec(s):
    """Python の書式の機能で，3桁ごとの区切りを入れる"""
    return f"{int(s):,}"


assert add_comma("1234567", trace=True) == "1,234,567"

CHOICES = {
    "ア": (A_I, B_GT1),
    "イ": (A_I, B_LTN),
    "ウ": (A_REST, B_GT1),
    "エ": (A_REST, B_LTN),
    "オ": (A_REST1, B_GT1),
    "カ": (A_REST1, B_LTN),
}
CASES = ["7", "42", "365", "1000", "98765", "123456", "1234567", "20261213", "999999999", "1234567890"]
ok = [k for k, (a, b) in CHOICES.items() if all(add_comma(s, a, b) == spec(s) for s in CASES)]
assert ok == ["エ"], ok

# 誤りの選択肢の，"1234567" での結果（解説に書く値）
assert add_comma("1234567", A_I, B_GT1) == "123,456,7"
assert add_comma("1234567", A_I, B_LTN) == "123,456,7"
assert add_comma("1234567", A_REST, B_GT1) == "1234,567,"
assert add_comma("1234567", A_REST1, B_GT1) == "12,345,67"
assert add_comma("1234567", A_REST1, B_LTN) == "12,345,67"
# イは，桁数が 3 の倍数のときだけ正しい結果になる。アは，そのときも末尾にコンマが付く
assert add_comma("123456", A_I, B_LTN) == "123,456"
assert add_comma("123456", A_I, B_GT1) == "123,456,"
