# sns-0188 の検証：最大値が現れる回数（1回の走査）。f({6, 4, 6, 9, 6, 2, 9, 6}) の戻り値を求める。
# 擬似言語を1行ずつ書き直したもの。配列は要素番号 1 から使うため、先頭に None を置く。
import json


def f(a):
    n = len(a) - 1
    mx = a[1]
    c = 1
    for i in range(2, n + 1):
        if a[i] > mx:
            mx = a[i]
            c = 1
        elif a[i] == mx:
            c = c + 1
    return c


computed = str(f([None, 6, 4, 6, 9, 6, 2, 9, 6]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["1", "2", "3", "4"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0188", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
