# sns-0078 の検証：それぞれを3で割った整数の商を足す関数 f を f(7, 8, 9) で実行する。
import json

def f(a, b, c):
    s = (a // 3) + (b // 3)  # 「÷ 3 の商」は切り捨ての整数の商
    s = s + (c // 3)
    return s

computed = str(f(7, 8, 9))
items = ["3", "7", "8", "9"]
choices = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0078", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
