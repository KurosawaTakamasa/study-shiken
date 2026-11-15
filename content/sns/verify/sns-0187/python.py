# sns-0187 の検証：配列が昇順（等しい値が続いてもよい）に並んでいるかの判定。
# 空欄に選択肢の式を1つずつ入れて動かし、問題文どおりの true / false を返すかを確かめる。
# 配列は要素番号 1 から使うため、先頭に None を置く。
import json

texts = ["a[i − 1] ≧ a[i]", "a[i − 1] < a[i]", "a[i − 1] > a[i]", "a[i] > a[1]"]
conds = [
    lambda a, i: a[i - 1] >= a[i],
    lambda a, i: a[i - 1] < a[i],
    lambda a, i: a[i - 1] > a[i],
    lambda a, i: a[i] > a[1],
]


def f(a, cond):
    n = len(a) - 1
    for i in range(2, n + 1):
        if cond(a, i):
            return False
    return True


cases = [[1, 2, 3, 4], [1, 1, 2, 2], [3, 2, 1], [1, 3, 2], [5], [2, 2, 2], [1, 2, 2, 1], [-3, 0, 0, 7], [4, 1]]
options = []
for ch, text, cond in zip(["ア", "イ", "ウ", "エ"], texts, conds):
    ok = all(f([None] + c, cond) == all(c[j] <= c[j + 1] for j in range(len(c) - 1)) for c in cases)
    options.append({"choice": ch, "text": text, "matches": ok})
hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0187", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else "",
                  "answer": hits[0]["choice"] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
