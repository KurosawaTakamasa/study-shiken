# sns-0025 の検証：f(1000) の戻り値（do〜while で桁数を数える）を求める。
import json

def f(n):
    c = 0
    while True:
        n = n // 10
        c = c + 1
        if not (n > 0):
            break
    return c

computed = str(f(1000))
options = ["1", "3", "4", "5"]
labels = ["ア", "イ", "ウ", "エ"]
res = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(labels, options)]
m = [r["choice"] for r in res if r["matches"]]
print(json.dumps({"questionId": "sns-0025", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": res, "notes": ""}, ensure_ascii=False))
