"""
sns-0055（二種類の文字の入替え）の検証。
擬似言語の手続 g を1行ずつ Python に書き直し，s = {"x", "y", "y", "z", "x", "y"} で呼び出した後の s を求めて，
すべての選択肢と比べる。配列は参照で渡すので，手続の中の書き換えが呼び出した側の s に残る。
"""
import json


def g(s):
    for i in range(1, len(s) + 1):
        if s[i - 1] == "x":
            s[i - 1] = "y"
        elif s[i - 1] == "y":
            s[i - 1] = "x"


def fmt(arr):
    return "{" + ", ".join('"' + v + '"' for v in arr) + "}"


s = ["x", "y", "y", "z", "x", "y"]
g(s)
computed = fmt(s)
choices = ["ア", "イ", "ウ", "エ"]
texts = [
    '{"x", "x", "x", "z", "x", "x"}',
    '{"x", "y", "y", "z", "x", "y"}',
    '{"y", "x", "x", "z", "y", "x"}',
    '{"y", "y", "y", "z", "y", "y"}',
]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0055",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
