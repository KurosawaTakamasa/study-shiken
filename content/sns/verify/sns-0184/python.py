# sns-0184 の検証：安く買って後で高く売る差額の最大。f({6, 9, 4, 10, 2, 8, 9}) の戻り値を求める。
# 擬似言語を1行ずつ書き直したもの。配列は要素番号 1 から使うため、先頭に None を置く。
import json


def f(a):
    n = len(a) - 1
    lo = a[1]
    best = 0
    for i in range(2, n + 1):
        if a[i] - lo > best:
            best = a[i] - lo
        if a[i] < lo:
            lo = a[i]
    return best


computed = str(f([None, 6, 9, 4, 10, 2, 8, 9]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["3", "6", "7", "8"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0184", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
