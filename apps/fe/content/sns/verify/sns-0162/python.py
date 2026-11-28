# sns-0162 の検証：手続 proc で，if 文の中の代入が実行される回数の合計を数える。
import json

count = 0


def proc():
    global count
    x = 12
    if x > 10:
        x = x - 5
        count += 1
    if x > 5:
        x = x - 5
        count += 1
    if x % 2 == 0:
        x = x + 3
        count += 1
    if x < 6:
        x = x * 2
        count += 1


proc()
computed = str(count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["1", "4", "3", "5"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0162", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
