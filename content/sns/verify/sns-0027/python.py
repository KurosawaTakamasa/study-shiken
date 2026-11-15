# sns-0027 の検証：a = {1, 2, 3, 4, 5} で f(a) を呼んだ後の a を求める（要素番号は1から）。
import json

def f(a):
    # a[0] をダミーにして、要素番号 1 からを擬似言語と同じに扱う
    n = (len(a) - 1) - 1  # aの要素数 − 1
    i = 1
    while i <= n:
        tmp = a[i]
        a[i] = a[i + 1]
        a[i + 1] = tmp
        i = i + 2

a = [None, 1, 2, 3, 4, 5]
f(a)
computed = "{" + ", ".join(str(x) for x in a[1:]) + "}"
options = ["{2, 1, 4, 3, 5}", "{2, 1, 4, 5, 3}", "{2, 3, 4, 5, 1}", "{5, 4, 3, 2, 1}"]
labels = ["ア", "イ", "ウ", "エ"]
res = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(labels, options)]
m = [r["choice"] for r in res if r["matches"]]
print(json.dumps({"questionId": "sns-0027", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": res, "notes": ""}, ensure_ascii=False))
