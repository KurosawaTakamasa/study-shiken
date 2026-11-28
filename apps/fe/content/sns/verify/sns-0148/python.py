# sns-0148（互いに呼び合う二つの関数）の検証。
# 擬似言語の関数 f・g を1行ずつ Python に書き直し、f(4) の戻り値を選択肢と比べる。
import json


def f(n):
    if n == 0:
        return 0
    return g(n - 1) + 1


def g(n):
    if n == 0:
        return 0
    return f(n - 1) * 2


computed = str(f(4))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["2", "3", "6", "7"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0148", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options,
                  "notes": ""}, ensure_ascii=False))
