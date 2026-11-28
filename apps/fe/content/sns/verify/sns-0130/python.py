# sns-0130 の検証：関数 g を g(758, 267) で呼び出したときに、
# cnt ← cnt + 1 が実行される回数を、擬似言語を1行ずつ Python に書き直して数える。
import json

exec_count = 0  # cnt ← cnt + 1 が実行された回数（検証用に数える）


def g(a, b):
    global exec_count
    c = 0
    cnt = 0
    loop = 0
    while a > 0 or b > 0:
        loop += 1
        if loop > 10000:
            raise RuntimeError("止まらない繰返し")
        if (a % 10) + (b % 10) + c >= 10:
            c = 1
            cnt = cnt + 1
            exec_count += 1
        else:
            c = 0
        a = a // 10
        b = b // 10
    return cnt


result = g(758, 267)
computed = str(exec_count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["1", "2", "3", "4"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0130",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
