"""
sns-0057（置き場所の配列を使った並べ替え）の検証。
擬似言語の手続 f を1行ずつ Python に書き直し，a = {40, 10, 30, 20}，r = {2, 4, 1, 3} で呼び出した後の a を求めて，
すべての選択肢と比べる。r の値は1から始まる要素番号なので，b[r[i] - 1] として読む。
"""
import json


def f(a, r):
    b = [None] * len(a)  # aの要素数個の未定義の値
    for i in range(1, len(a) + 1):
        b[r[i - 1] - 1] = a[i - 1]
    for i in range(1, len(a) + 1):
        a[i - 1] = b[i - 1]


a = [40, 10, 30, 20]
r = [2, 4, 1, 3]
f(a, r)
computed = "{" + ", ".join(str(v) for v in a) + "}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{30, 40, 20, 10}", "{10, 20, 40, 30}", "{10, 20, 30, 40}", "{40, 30, 20, 10}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0057",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
