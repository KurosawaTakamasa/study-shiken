# sns-0168 の検証：split(1, 5) を呼び出したときの split の呼出し回数（最初の呼出しを含む）を数える。
import json

count = 0


def split(l, r):
    global count
    count = count + 1  # 呼び出されるたびに数える
    if l >= r:
        return
    m = (l + r) // 2
    split(l, m)
    split(m + 1, r)


split(1, 5)
computed = str(count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["4", "5", "7", "9"]
options = [{"choice": ch, "text": tx, "matches": tx == computed} for ch, tx in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0168", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
