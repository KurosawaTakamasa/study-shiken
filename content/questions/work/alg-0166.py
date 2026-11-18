"""
alg-0166（郵便番号の形式の判定）のトレース表を作るプログラム。
空欄 a，b に正解（i が 4 と等しい，digits が 7 と等しい）を入れて，問題文の例の文字列を判定し，
文字列ごとに digits の最終値（途中で false を返したときはその位置）と戻り値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，正しい形式の判定と一致することを assert で確かめます（print はしません）。
"""
import itertools
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "i が 4 と等しい": lambda i, digits, s: i == 4,
    "digits が 3 と等しい": lambda i, digits, s: digits == 3,
    "i が 3 と等しい": lambda i, digits, s: i == 3,
}
B = {
    "digits が 7 と等しい": lambda digits, s: digits == 7,
    "sの文字数 が 8 と等しい": lambda digits, s: len(s) == 8,
}


def is_postal(s, a, b):
    """戻り値は (判定, 説明)。説明はトレース表用"""
    digits = 0
    for i in range(1, len(s) + 1):
        c = s[i - 1]
        if c.isdigit():
            digits += 1
        elif c == "-" and A[a](i, digits, s):
            pass
        else:
            return False, f"{i}文字目で false"
    return B[b](digits, s), f"digits ＝ {digits}"


EXAMPLES = ["123-4567", "1234567", "12-34567", "123-456", "123--4567"]
for s in EXAMPLES:
    r, note = is_postal(s, "i が 4 と等しい", "digits が 7 と等しい")
    emit([f'"{s}"', note, "true" if r else "false"])


def spec(s):
    """正しい形式かどうか（確かめ用の別の方法）"""
    if len(s) == 7:
        return s.isdigit()
    return len(s) == 8 and s[:3].isdigit() and s[3] == "-" and s[4:].isdigit()


CHOICES = {
    "ア": ("i が 4 と等しい", "digits が 7 と等しい"),
    "イ": ("digits が 3 と等しい", "digits が 7 と等しい"),
    "ウ": ("i が 3 と等しい", "digits が 7 と等しい"),
    "エ": ("i が 4 と等しい", "sの文字数 が 8 と等しい"),
    "オ": ("digits が 3 と等しい", "sの文字数 が 8 と等しい"),
}
ALL = ["".join(p) for n in range(0, 10) for p in itertools.product("1-", repeat=n)]


def ok(a, b):
    return all(is_postal(s, a, b)[0] == spec(s) for s in ALL)


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
