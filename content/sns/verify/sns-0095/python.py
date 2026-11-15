"""
sns-0095（二つの配列を交互に並べる）の検証です。
選択肢の式を1つずつ空欄に入れたプログラムを、いくつもの入力で動かし、
c が a[1], b[1], a[2], b[2], … の順になるかを確かめます。
擬似言語の配列は要素番号が1から始まるので、Python では先頭に使わない要素（None）を置いて番号を合わせます。
"""
import json

choices = ["ア", "イ", "ウ", "エ"]
texts = ["2 × i + 1", "i + n", "2 × i", "2 × i − 2"]
exprs = [
    lambda i, n: 2 * i + 1,
    lambda i, n: i + n,
    lambda i, n: 2 * i,
    lambda i, n: 2 * i - 2,
]


def run(a_list, b_list, expr):
    """a, b（0始まりの list）を受け取り、空欄に expr を入れたプログラムの結果 c を返す。範囲外ならエラー。"""
    a = [None] + a_list
    b = [None] + b_list
    n = len(a_list)                 # 整数型: i, n ← aの要素数
    c = [None] * (2 * n + 1)        # c の要素数は a の2倍（1〜2n）
    for i in range(1, n + 1):       # for (i を 1 から n まで 1 ずつ増やす)
        c[2 * i - 1] = a[i]
        k = expr(i, n)
        if k < 1 or k > 2 * n:
            raise IndexError("範囲外")
        c[k] = b[i]
    return c[1:]


tests = [
    ([1], [2]),
    ([1, 3], [2, 4]),
    ([1, 3, 5], [2, 4, 6]),
    ([10, 30, 50, 70], [20, 40, 60, 80]),
    ([7, 7, 7, 7, 7], [8, 8, 8, 8, 8]),
    ([0, -1, 5, 9, 2, 4], [3, 3, -2, 1, 0, 6]),
]

options = []
for c_, t, e in zip(choices, texts, exprs):
    ok = True
    for a, b in tests:
        expected = [v for pair in zip(a, b) for v in pair]
        try:
            if run(a, b, e) != expected:
                ok = False
        except IndexError:
            ok = False
    options.append({"choice": c_, "text": t, "matches": ok})

matched = [o for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0095", "language": "python",
    "computed": " / ".join(o["text"] for o in matched),
    "answer": matched[0]["choice"] if len(matched) == 1 else None,
    "options": options, "notes": "",
}, ensure_ascii=False))
