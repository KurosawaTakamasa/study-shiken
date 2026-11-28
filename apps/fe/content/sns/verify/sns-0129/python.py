# sns-0129（残高が足りない引出しを飛ばす）の検証：擬似言語の関数 f を Python に1行ずつ書き直して実行する。
import json

def f(b, a):
    # 擬似言語の配列は要素番号1から。Python の list は0からなので a[i - 1] で読む
    i = 1
    while i <= len(a):
        if b >= a[i - 1]:
            b = b - a[i - 1]
        i += 1
    return b

computed = str(f(500, [300, 400, 150, 100, 50]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["0", "50", "200", "−500"]
options = [{"choice": c, "text": t, "matches": t.replace("−", "-") == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0129", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
