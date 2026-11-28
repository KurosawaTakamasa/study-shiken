# sns-0120 の検証：手続 g が出力する値を、擬似言語を1行ずつ Python に書き直して求める。
# 二次元配列の要素番号は1から始まるので、Python では [i-1][j-1] で参照する。
import json

out = []

def g():
    a = [[3, 1, 4], [2, 6, 5]]
    for j in range(1, 4):
        s = 0
        for i in range(1, 3):
            s = s + a[i - 1][j - 1]
        out.append(s)

g()
computed = ", ".join(str(x) for x in out)
items = ["8, 13", "5, 12, 21", "3, 5, 1, 7, 4, 9", "5, 7, 9"]
choices = ["ア", "イ", "ウ", "エ"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0120", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
