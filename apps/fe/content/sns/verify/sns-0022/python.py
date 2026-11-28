# sns-0022 の検証：関数 f を f(11) として呼び出したとき，c ← c + 1 の行を実行する回数を数える。
import json

count = 0


def f(i):
    global count
    c = 0
    while i > 1:
        i = i // 2   # i ÷ 2 の商
        c = c + 1
        count += 1   # c ← c + 1 の実行回数を数える
    return c


f(11)
computed = str(count)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["2", "3", "4", "5"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0022", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
