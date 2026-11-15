# sns-0159 の検証：手続 gen を gen(3, "") で呼び出したとき，4番目に出力される文字列を求める。
import json

outputs = []


def gen(n, s):
    if n == 0:
        outputs.append(s)  # s を出力する
    else:
        gen(n - 1, s + "0")
        gen(n - 1, s + "1")


gen(3, "")
computed = '"' + outputs[3] + '"'  # 4番目（Python は 0 から数える）
choices = ["ア", "イ", "ウ", "エ"]
texts = ['"010"', '"100"', '"011"', '"110"']
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0159", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
