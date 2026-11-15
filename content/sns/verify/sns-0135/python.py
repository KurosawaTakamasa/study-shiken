# sns-0135 の検証：関数 f を f({9, 6, 2, 6, 9, 1}) で呼び出したときの戻り値を求める。
import json

def f(a):
    seen = [None] + [False] * 9  # 要素番号 1〜9
    for i in range(1, len(a)):
        if seen[a[i]]:
            return a[i]
        seen[a[i]] = True
    return 0

r = str(f([None, 9, 6, 2, 6, 9, 1]))
opts = [("ア", "0"), ("イ", "4"), ("ウ", "6"), ("エ", "9")]
options = [{"choice": c, "text": t, "matches": t == r} for c, t in opts]
m = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0135", "language": "python", "computed": r,
                  "answer": m[0]["choice"] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
