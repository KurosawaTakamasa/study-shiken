# sns-0130（筆算の足し算で繰上がりが起こる回数）の検証：関数 g を Python に書き直し、cnt ← cnt + 1 の実行回数を数える。
import json

def g(a, b):
    c = 0
    cnt = 0
    executed = 0  # cnt ← cnt + 1 が実行された回数を別に数える
    while a > 0 or b > 0:
        if (a % 10) + (b % 10) + c >= 10:
            c = 1
            cnt = cnt + 1
            executed += 1
        else:
            c = 0
        a = a // 10
        b = b // 10
    return cnt, executed

_, n = g(758, 267)
computed = str(n)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["1", "3", "2", "4"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0130", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
