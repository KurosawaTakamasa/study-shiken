# sns-0152 の検証：直前の二つの値の和を出力していく手続 g を，擬似言語どおりに Python に書き直して実行する。
import json

out = []
def g():
    a = 2
    b = 3
    for i in range(1, 5):
        c = a + b
        out.append(c)
        a = b
        b = c

g()
computed = ", ".join(str(x) for x in out)
items = ["3, 5, 8, 13", "5, 7, 9, 11", "5, 10, 20, 40", "5, 8, 13, 21"]
opts = [{"choice": k, "text": t, "matches": t == computed} for k, t in zip("アイウエ", items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0152", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
