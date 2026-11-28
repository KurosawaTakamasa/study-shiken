# sns-0137 の検証：手続 mark を mark(1, 6, 1) で呼び出した後の大域変数の配列 a の内容を求める。
import json

a = [None] + [0] * 6  # 要素番号 1〜6

def mark(l, r, d):
    if l > r:
        return
    m = (l + r) // 2
    a[m] = d
    mark(l, m - 1, d + 1)
    mark(m + 1, r, d + 1)

mark(1, 6, 1)
r = "{" + ", ".join(str(x) for x in a[1:]) + "}"
opts = [("ア", "{2, 3, 1, 3, 2, 3}"), ("イ", "{3, 2, 3, 1, 3, 2}"), ("ウ", "{2, 3, 1, 5, 4, 6}"), ("エ", "{2, 0, 1, 0, 2, 0}")]
options = [{"choice": c, "text": t, "matches": t == r} for c, t in opts]
m = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0137", "language": "python", "computed": r,
                  "answer": m[0]["choice"] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
