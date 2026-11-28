# sns-0074 の検証：スタックの上の二つを取り出して差を積み直す関数 f を f({5, 1, 2}) で実行する。
import json

def f(st):
    # 擬似言語の要素番号は1から。Python の list は0からなので st[len(st)-1] が末尾。
    while len(st) >= 2:
        x = st[len(st) - 1]
        st.pop()
        y = st[len(st) - 1]
        st.pop()
        st.append(x - y)
    return st[0]

r = f([5, 1, 2])
computed = str(r).replace("-", "−")
items = ["−6", "−4", "−2", "6"]
choices = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0074", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
