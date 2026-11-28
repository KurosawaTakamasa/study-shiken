# sns-0010（貯金が目標額に届くまでの月数）の検証。行 n ← n + 1 の実行回数を数える。
import json

count = 0
def f():
    global count
    m = 1000
    n = 0
    while m < 2000:
        m = m + (m // 10) + 200
        n = n + 1
        count += 1
    return n

f()
computed = str(count)
items = ["3", "4", "5", "8"]
choices = "アイウエ"
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
hit = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0010", "language": "python", "computed": computed,
                  "answer": hit[0] if len(hit) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
