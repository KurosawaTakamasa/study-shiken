# sns-0125 の検証：途中の結果を引数で渡す再帰。f(3, 0) の戻り値を求める。
import json

def f(n, acc):
    if n == 0:
        return acc
    return f(n - 1, acc * 2 + n)

computed = str(f(3, 0))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["8", "11", "17", "34"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0125", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
