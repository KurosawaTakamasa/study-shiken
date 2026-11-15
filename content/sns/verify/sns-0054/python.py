"""
sns-0054（二つの配列の同じ位置の積の和）の検証。
擬似言語の関数 f を1行ずつ Python に書き直し，f({2, 0, 3, 1}, {150, 400, 80, 250}) の戻り値を求めて，
すべての選択肢と比べる。擬似言語の要素番号は1から，Python の list は0からなので，[i - 1] で読む。
"""
import json


def f(q, p):
    s = 0
    for i in range(1, len(q) + 1):
        s = s + q[i - 1] * p[i - 1]
    return s


computed = str(f([2, 0, 3, 1], [150, 400, 80, 250]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["540", "790", "1190", "5280"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0054",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
