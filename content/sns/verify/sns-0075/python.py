# sns-0075 の検証：環状のリスト nxt を k 回進む関数 f を f(4, 7) で実行する。
import json

def f(s, k):
    nxt = [None, 4, 1, 2, 5, 3]  # 要素番号1から使うため、先頭にダミーを置く
    p = s
    for i in range(1, k + 1):
        p = nxt[p]
    return p

computed = str(f(4, 7))
items = ["1", "2", "3", "5"]
choices = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0075", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
