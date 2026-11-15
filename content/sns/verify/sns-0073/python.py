# sns-0073 の検証：手続 f を f(20) で呼び出したとき、最初の呼出しを含めて f が呼び出される回数を数える。
import json

count = 0


def f(n):
    global count
    count += 1  # 呼び出された回数を数える
    if n > 1:
        f(n // 2)  # n ÷ 2 の商


f(20)
computed = str(count)

choices = ["ア", "イ", "ウ", "エ"]
texts = ["5", "4", "3", "2"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0073", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
