# sns-0039 の検証：倍数を順に調べて最小公倍数を求める関数 f を f(12, 9) で呼び出したときの戻り値を求める。
import json


def f(a, b):
    m = a
    count = 0
    while m % b != 0:
        count += 1
        if count > 100000:
            raise RuntimeError("止まらない")
        m = m + a
    return m


computed = str(f(12, 9))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["3", "24", "36", "108"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0039",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
