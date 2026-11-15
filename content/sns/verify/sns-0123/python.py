# sns-0123 の検証：f({2, 3, 6, 4, 5, 1}) の戻り値（交換の回数 c）を、擬似言語を1行ずつ Python に書き直して求める。
# 配列の要素番号は1から始まるので、先頭にダミーを置いて a[1] から使う。
import json

def f(a):
    a = [None] + a
    c = 0
    for i in range(1, len(a)):
        guard = 0
        while a[i] != i:
            guard += 1
            if guard > 1000:
                raise RuntimeError("止まらない")
            t = a[i]
            a[i] = a[t]
            a[t] = t
            c = c + 1
    return c

computed = str(f([2, 3, 6, 4, 5, 1]))
items = ["2", "3", "4", "7"]
choices = ["ア", "イ", "ウ", "エ"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0123", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
