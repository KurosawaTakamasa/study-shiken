# sns-0179 の検証：f({4, 5, 6, 3, 2, 1}) で p ← nx[p] が実行される回数を数える
import json

count = 0

def f(nx):
    global count
    # nx は擬似言語の配列（要素番号1から）。Python では nx[p - 1] で読む
    p = 1
    guard = 0
    while True:  # do ... while
        p = nx[p - 1]
        count += 1
        guard += 1
        if guard > 1000:
            raise RuntimeError("止まらない")
        if not (p != 1):
            break

f([4, 5, 6, 3, 2, 1])
computed = str(count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["2", "3", "4", "6"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0179", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
