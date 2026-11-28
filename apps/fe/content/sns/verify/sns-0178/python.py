# sns-0178 の検証：手続 div を div(3, 7) として呼び出したとき，出力される値を順に集める。
import json

outputs = []


def div(a, b):
    r = a
    for i in range(1, 4 + 1):
        r = r * 10
        outputs.append(r // b)  # (r ÷ b の商) を出力する
        r = r % b


div(3, 7)
computed = " ".join(str(x) for x in outputs)
items = ["2 6 4 5", "4 2 8 5", "4 4 4 4", "0 4 2 8"]
marks = ["ア", "イ", "ウ", "エ"]
options = [{"choice": m, "text": t, "matches": t == computed} for m, t in zip(marks, items)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0178",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
