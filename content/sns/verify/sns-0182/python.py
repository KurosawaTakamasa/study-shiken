# sns-0182 の検証：f({5, 0, 8, 0, 3}) の出力を求める
import json

out = []

def f(a):
    first = True
    for i in range(1, len(a) + 1):
        if a[i - 1] != 0:
            if not first:
                out.append("-")
            out.append(str(a[i - 1]))
            first = False

f([5, 0, 8, 0, 3])
computed = "".join(out)  # 改行せずに続けて表示
choices = ["ア", "イ", "ウ", "エ"]
texts = ["-5-8-3", "5--8--3", "5-0-8-0-3", "5-8-3"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0182", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
