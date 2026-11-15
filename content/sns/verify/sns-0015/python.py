"""
sns-0015（三つの変数の比較と交換による整列）の検証用プログラム。
擬似言語の手続 proc を1行ずつ Python に書き直し，
最後の行まで実行し終えたときの a，b，c の値を求めて，選択肢と比べる。
"""
import json


def proc():
    a, b, c, t = 8, 5, 2, None
    if a > b:
        t = a
        a = b
        b = t
    if b > c:
        t = b
        b = c
        c = t
    return a, b, c


a, b, c = proc()
computed = f"a = {a}, b = {b}, c = {c}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["a = 5, b = 2, c = 8", "a = 2, b = 5, c = 8", "a = 5, b = 8, c = 2", "a = 8, b = 5, c = 2"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0015",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
