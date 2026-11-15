# sns-0100 の検証：再帰関数 f を f(5, 2) で呼び出したときの戻り値を求める。
import json

def f(n, k):
    if n == 0:
        return 1
    elif n < 0 or k == 0:
        return 0
    return f(n - k, k) + f(n, k - 1)

r = str(f(5, 2))
texts = [("ア", "1"), ("イ", "2"), ("ウ", "3"), ("エ", "8")]
options = [{"choice": c, "text": t, "matches": t == r} for c, t in texts]
ok = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0100", "language": "python", "computed": r,
                  "answer": ok[0] if len(ok) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
