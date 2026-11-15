# sns-0133（前後の空白を除いた部分の文字数）の検証：関数 f を Python に1行ずつ書き直して実行する。
import json

def f(s):
    # s[i] は i 文字目（1から）。Python の文字列は0からなので s[i - 1] で読む
    l = 1
    r = len(s)
    while s[l - 1] == "_":
        l = l + 1
    while s[r - 1] == "_":
        r = r - 1
    return r - l + 1

computed = str(f("__ab__cd___"))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["6", "5", "4", "9"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0133", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
