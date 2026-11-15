# sns-0102 の検証：proc({5, 5, 2, 1, 4, 3}) で「top ← top − 1」を実行する回数を数える。
import json

count = 0

def proc(a):
    global count
    a = [None] + a  # 1 始まり
    st = [None] * len(a)  # st[1]〜st[aの要素数]
    top = 0
    for i in range(1, len(a)):
        while top > 0 and st[top] < a[i]:
            top = top - 1
            count += 1
        top = top + 1
        st[top] = a[i]

proc([5, 5, 2, 1, 4, 3])
r = str(count)
texts = [("ア", "1"), ("イ", "2"), ("ウ", "3"), ("エ", "4")]
options = [{"choice": c, "text": t, "matches": t == r} for c, t in texts]
ok = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0102", "language": "python", "computed": r,
                  "answer": ok[0] if len(ok) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
