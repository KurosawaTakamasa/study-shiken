# sns-0139（座席の横と縦の距離の和）の検証。
# 擬似言語の関数 f を1行ずつ Python に書き直し、f({2, 7}, {5, 3}) の戻り値を求めて、
# すべての選択肢と比べる。要素番号は1から始まるので、Python の list では添字を1引く。
import json


def f(p, q):
    dr = p[1 - 1] - q[1 - 1]
    dc = p[2 - 1] - q[2 - 1]
    if dr < 0:
        dr = -dr
    if dc < 0:
        dc = -dc
    return dr + dc


computed = str(f([2, 7], [5, 3]))
options = ["1", "12", "7", "−1"]
marks = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": m, "text": t, "matches": t.replace("−", "-") == computed} for m, t in zip(marks, options)]
hits = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0139", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": opts,
                  "notes": ""}, ensure_ascii=False))
