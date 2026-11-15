# sns-0095（二つの配列を交互に並べる）の検証。
# 空欄に選択肢の式を1つずつ入れたプログラムを動かし、c が a[1], b[1], a[2], b[2], … の順になるかを
# 複数の入力（要素数1・2・3・5・8、負の数や重複を含む）で確かめる。
# 擬似言語の配列は要素番号1から始まるので、番号0は使わない（範囲の外の番号に書き込んだらエラーとする）。
import json

choices = ["ア", "イ", "ウ", "エ"]
texts = ["2 × i + 1", "i + n", "2 × i", "2 × i − 2"]
exprs = [lambda i, n: 2 * i + 1, lambda i, n: i + n, lambda i, n: 2 * i, lambda i, n: 2 * i - 2]

tests = [
    ([1], [2]),
    ([1, 3], [2, 4]),
    ([5, 6, 7], [8, 9, 10]),
    ([-1, 0, 0, 3, 9], [4, 4, -2, 7, 1]),
    (list(range(1, 9)), list(range(11, 19))),
]


def run(expr, a_list, b_list):
    a = [None] + a_list
    b = [None] + b_list
    n = len(a_list)                       # 整数型: i, n ← aの要素数
    c = [None] + [None] * (2 * n)         # c の要素数は a の2倍（未定義の値で埋める）
    for i in range(1, n + 1):
        k1 = 2 * i - 1
        if not (1 <= k1 <= 2 * n):
            raise IndexError
        c[k1] = a[i]
        k2 = expr(i, n)
        if not (1 <= k2 <= 2 * n):
            raise IndexError
        c[k2] = b[i]
    return c[1:]


options = []
for ch, t, e in zip(choices, texts, exprs):
    ok = True
    for a_list, b_list in tests:
        expected = []
        for x, y in zip(a_list, b_list):
            expected += [x, y]
        try:
            if run(e, a_list, b_list) != expected:
                ok = False
        except IndexError:
            ok = False
    options.append({"choice": ch, "text": t, "matches": ok})

hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0095", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else "",
                  "answer": hits[0]["choice"] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
