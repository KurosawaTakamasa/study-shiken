# sns-0183 の検証：f({100, 60, 250}) の出力を求める（v の初期値 200，256 で割った余り）
import json

out = []

def f(a):
    v = 200
    for i in range(1, len(a) + 1):
        v = (v + a[i - 1]) % 256
    out.append(str(v))

f([100, 60, 250])
computed = "".join(out)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["44", "98", "100", "255"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0183", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
