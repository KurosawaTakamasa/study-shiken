# sns-0104（hhmm形式の時刻に分を加える）の検証。
# 擬似言語の関数 f を1行ずつ Python に書き直し，f(945, 50) の戻り値を選択肢と比べる。
import json


def f(t, d):
    m = (t // 100) * 60 + (t % 100) + d
    return (m // 60) * 100 + (m % 60)


computed = str(f(945, 50))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["635", "935", "995", "1035"]
options = [{"choice": c, "text": x, "matches": x == computed} for c, x in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0104", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
