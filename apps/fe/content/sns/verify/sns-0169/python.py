# sns-0169 の検証：手続 proc を実行したときの出力を求め、すべての選択肢と比べる。
import json

out = []


def proc():
    a = 3
    b = a + 2
    out.append(a)
    a = b * 3
    out.append(b)
    b = a - b
    out.append(a + b)


proc()
computed = "，".join(str(v) for v in out)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["3，5，25", "3，5，20", "3，10，25", "15，10，25"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0169", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
