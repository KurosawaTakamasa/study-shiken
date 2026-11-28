# sns-0170 の検証：関数 f の戻り値（繰返しの回数 c）を求め、すべての選択肢と比べる。
import json


def f():
    i = 1
    c = 0
    while i < 20:
        if i % 2 == 0:
            i = i + 3
        else:
            i = i * 2
        c = c + 1
    return c


computed = str(f())
choices = ["ア", "イ", "ウ", "エ"]
texts = ["4", "5", "6", "7"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0170", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
