"""
sns-0189 の検証：配列の後半の半分の要素の合計を返す関数 f の空欄（for の開始値）。
選択肢の式を1つずつ空欄に入れて動かし、後半の合計を返すかを複数の入力で確かめる。
擬似言語の配列は要素番号1から始まるので、先頭にダミーを置いて a[1] から使う。
"""
import json

OPTIONS = [
    ("ア", "n ÷ 2 + 1", lambda n: n // 2 + 1),
    ("イ", "n ÷ 2", lambda n: n // 2),
    ("ウ", "n ÷ 2 − 1", lambda n: n // 2 - 1),
    ("エ", "(n + 1) ÷ 2 の商", lambda n: (n + 1) // 2),
]


def f(a_list, start_expr):
    a = [None] + a_list  # a[1] から使う
    n = len(a_list)
    s = 0
    i = start_expr(n)
    while i <= n:
        if i < 1 or i > n:
            raise IndexError("要素番号が範囲外")
        s = s + a[i]
        i += 1
    return s


def expected(a_list):
    n = len(a_list)
    return sum(a_list[n // 2:])


TESTS = [
    [1, 2, 3, 4, 5, 6],
    [10, 20],
    [5, -3, 7, 2],
    [0, 0, 0, 0, 0, 0, 0, 9],
    [3, 1, 4, 1, 5, 9, 2, 6, 5, 3],
    [7, 8, 9, 1, 2, 3],
]

options = []
matched = []
for choice, text, expr in OPTIONS:
    ok = True
    for t in TESTS:
        try:
            if f(t, expr) != expected(t):
                ok = False
                break
        except Exception:
            ok = False
            break
    options.append({"choice": choice, "text": text, "matches": ok})
    if ok:
        matched.append(choice)

result = {
    "questionId": "sns-0189",
    "language": "python",
    "computed": " / ".join(o["text"] for o in options if o["matches"]),
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}
print(json.dumps(result, ensure_ascii=False))
