# sns-0119 の検証：関数 f(3072, 4) の戻り値を、擬似言語を1行ずつ Python に書き直して求める。
import json

def f(n, k):
    for i in range(1, k + 1):
        n = (n % 10) * 1000 + n // 10
    return n

computed = str(f(3072, 4))
items = ["372", "723", "3072", "7230"]
choices = ["ア", "イ", "ウ", "エ"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0119", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
