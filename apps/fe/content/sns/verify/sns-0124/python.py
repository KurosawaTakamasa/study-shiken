# sns-0124 の検証：整列済み配列での探索の打切り。for の繰返しの処理が実行される回数を数える。
import json

count = 0

def f(a, x):
    global count
    # 擬似言語の要素番号 1〜n を、Python の list では a[i - 1] として読む
    for i in range(1, len(a) + 1):
        count += 1
        if a[i - 1] == x:
            return i
        elif a[i - 1] > x:
            return 0
    return 0

f([2, 5, 9, 14, 20, 27], 10)
computed = str(count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["1", "3", "4", "6"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0124", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
