# sns-0009（加算と減算だけでの値の交換）の検証。擬似言語を1行ずつ Python に書き直して実行する。
import json

a = 7
b = 12
a = a + b
b = a - b
a = a - b
computed = f"a＝{a}，b＝{b}"
items = ["a＝12，b＝7", "a＝24，b＝−5", "a＝7，b＝12", "a＝7，b＝7"]
choices = "アイウエ"
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
hit = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0009", "language": "python", "computed": computed,
                  "answer": hit[0] if len(hit) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
