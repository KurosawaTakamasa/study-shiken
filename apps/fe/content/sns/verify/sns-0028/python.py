# sns-0028 の検証：f("monitor", "monster") の戻り値（共通する先頭部分の文字数）を求める。
import json

def f(s, t):
    # s[i]（1から）は Python では s[i - 1]
    i = 1
    n = len(s)
    if len(t) < n:
        n = len(t)
    # and は左が偽なら右を評価しない（Python の and も同じ）
    while i <= n and s[i - 1] == t[i - 1]:
        i = i + 1
    return i - 1

computed = str(f("monitor", "monster"))
options = ["0", "3", "4", "5"]
labels = ["ア", "イ", "ウ", "エ"]
res = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(labels, options)]
m = [r["choice"] for r in res if r["matches"]]
print(json.dumps({"questionId": "sns-0028", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": res, "notes": ""}, ensure_ascii=False))
