# sns-0024 の検証：前判定（while）と後判定（do〜while）の繰返しで出力される値を求める。
import json

out = []

def f():
    n = 5
    while n < 5:
        out.append(n)
        n = n + 1
    # do 〜 while：まず1回実行してから条件を判定する
    while True:
        out.append(n)
        n = n + 1
        if not (n < 5):
            break

f()
computed = "，".join(str(x) for x in out) if out else "何も出力されない"
options = ["何も出力されない", "5，5", "5，6", "5"]
labels = ["ア", "イ", "ウ", "エ"]
res = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(labels, options)]
m = [r["choice"] for r in res if r["matches"]]
print(json.dumps({"questionId": "sns-0024", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": res, "notes": ""}, ensure_ascii=False))
