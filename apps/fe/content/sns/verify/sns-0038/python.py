# sns-0038（増加から減少に変わる山の個数）の検証。f({2, 5, 5, 3, 6, 1, 1, 4, 2}) で if 文の条件が成り立つ回数を数える。
import json

hits = 0

def f(a):
    global hits
    # 擬似言語の配列は1から。先頭に未使用の要素を置いて番号をそろえる。
    a = [None] + a
    c = 0
    n = len(a) - 1
    for i in range(2, n - 1 + 1):
        if a[i - 1] < a[i] and a[i] > a[i + 1]:
            hits += 1  # 条件が成り立った回数を数える
            c = c + 1
    return c

f([2, 5, 5, 3, 6, 1, 1, 4, 2])
computed = str(hits)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["1", "2", "3", "4"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0038", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
