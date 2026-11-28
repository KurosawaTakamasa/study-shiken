# sns-0029 の検証：手続 sortDesc の空欄に選択肢の式を1つずつ入れて動かし、
# 配列を降順に整列できるかを、複数の入力で確かめる。
# 擬似言語の配列は要素番号が 1 から始まるので、Python では a[0] を使わないダミーにして合わせる。
import json
import random

OPTIONS = [
    ("ア", "a[i] < a[j]", lambda a, i, j: a[i] < a[j]),
    ("イ", "a[i] > a[j]", lambda a, i, j: a[i] > a[j]),
    ("ウ", "a[j] < a[j − 1]", lambda a, i, j: a[j] < a[j - 1]),
    ("エ", "a[i] ≠ a[j]", lambda a, i, j: a[i] != a[j]),
]


def sortDesc(a, cond):
    # a は先頭にダミーを入れた list（a[1]〜a[n] が本体）
    n = len(a) - 1
    for i in range(1, n - 1 + 1):
        for j in range(i + 1, n + 1):
            if cond(a, i, j):
                t = a[i]
                a[i] = a[j]
                a[j] = t


random.seed(29)
inputs = [
    [3, 1, 4, 1, 5],
    [1],
    [2, 1],
    [1, 2],
    [5, 4, 3, 2, 1],
    [1, 2, 3, 4, 5],
    [7, 7, 7],
    [0, -3, 8, -3, 2, 9],
]
inputs += [[random.randint(-10, 10) for _ in range(random.randint(1, 9))] for _ in range(50)]

options = []
for choice, text, cond in OPTIONS:
    ok = True
    for data in inputs:
        a = [None] + list(data)
        try:
            sortDesc(a, cond)
        except Exception:
            ok = False
            break
        if a[1:] != sorted(data, reverse=True):
            ok = False
            break
    options.append({"choice": choice, "text": text, "matches": ok})

hits = [o for o in options if o["matches"]]
result = {
    "questionId": "sns-0029",
    "language": "python",
    "computed": hits[0]["text"] if len(hits) == 1 else "",
    "answer": hits[0]["choice"] if len(hits) == 1 else None,
    "options": options,
    "notes": "" if len(hits) == 1 else "当てはまる選択肢が1つに決まらない",
}
print(json.dumps(result, ensure_ascii=False))
