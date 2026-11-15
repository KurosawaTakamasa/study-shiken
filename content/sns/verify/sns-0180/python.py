# sns-0180 の検証：s = "letter"，t = "settle" で f(s, t) の戻り値を求める
import json

def f(s, t):
    # 配列は要素番号1から。Python では [i - 1] で読む
    used = [False] * len(t)
    c = 0
    for i in range(1, len(s) + 1):
        k = c
        for j in range(1, len(t) + 1):
            # and は左から順に評価（短絡評価）
            if c == k and (not used[j - 1]) and s[i - 1] == t[j - 1]:
                used[j - 1] = True
                c = c + 1
    return c

computed = str(f(list("letter"), list("settle")))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["3", "5", "6", "9"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0180", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
