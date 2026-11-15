# sns-0175 の検証：関数 f（n が 3 で何回割り切れるかを返す再帰）の空欄に，選択肢の式を1つずつ入れて動かす。
# 再帰が止まらない選択肢に備えて，再帰の深さに上限を付ける。
import json


class TooDeep(Exception):
    pass


def make_f(option):
    def f(n, depth=0):
        if depth > 2000:
            raise TooDeep()
        if n % 3 != 0:
            return 0
        if option == "ア":
            return 1 + f(n // 3, depth + 1)
        if option == "イ":
            return f(n // 3, depth + 1)
        if option == "ウ":
            return 1 + f(n - 1, depth + 1)
        if option == "エ":
            return 3 + f(n // 3, depth + 1)
    return f


def expected(n):
    k = 0
    while n % 3 == 0:
        n //= 3
        k += 1
    return k


tests = [54, 1, 2, 3, 9, 27, 81, 6, 10, 243, 486, 100]
items = ["1 + f(n ÷ 3 の商)", "f(n ÷ 3 の商)", "1 + f(n − 1)", "3 + f(n ÷ 3 の商)"]
marks = ["ア", "イ", "ウ", "エ"]
options = []
for m, t in zip(marks, items):
    f = make_f(m)
    ok = True
    for n in tests:
        try:
            if f(n) != expected(n):
                ok = False
        except (TooDeep, RecursionError):
            ok = False
    options.append({"choice": m, "text": t, "matches": ok})
matched = [o for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0175",
    "language": "python",
    "computed": matched[0]["text"] if len(matched) == 1 else "",
    "answer": matched[0]["choice"] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
