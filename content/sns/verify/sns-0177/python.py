# sns-0177 の検証：関数 climb を climb(11) として呼び出したときの戻り値を求める。
import json


def climb(h):
    d = 0
    pos = 0
    guard = 0  # 止まらない繰返しに備えた上限
    while pos < h:
        guard += 1
        if guard > 10000:
            raise RuntimeError("止まらない")
        d = d + 1
        pos = pos + 4
        if pos < h:
            pos = pos - 2
    return d


computed = str(climb(11))
items = ["3", "4", "5", "6"]
marks = ["ア", "イ", "ウ", "エ"]
options = [{"choice": m, "text": t, "matches": t == computed} for m, t in zip(marks, items)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0177",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
