# sns-0122 の検証：f("cat", "catalog") と f("cab", "ca") の戻り値を、擬似言語を1行ずつ Python に書き直して求める。
# 文字の要素番号は1から始まるので、Python では s[i-1] で参照する。
import json

def f(s, t):
    m = len(s)
    if len(t) < m:
        m = len(t)
    for i in range(1, m + 1):
        if s[i - 1] < t[i - 1]:
            return -1
        elif s[i - 1] > t[i - 1]:
            return 1
    return len(s) - len(t)

def fmt(x):
    return str(x).replace("-", "−")

computed = fmt(f("cat", "catalog")) + " と " + fmt(f("cab", "ca"))
items = ["−1 と 1", "−4 と 1", "4 と −1", "0 と 0"]
choices = ["ア", "イ", "ウ", "エ"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0122", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
