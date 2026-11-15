# sns-0084 の検証：手続 f（整列済みの配列の両端から交互に出力）を擬似言語どおりに書き直して実行する。
import json

out = []

def f(a):
    # 要素番号は 1 から。a[0] はダミー。
    l = 1
    r = len(a) - 1
    while l < r:
        out.append(a[l])
        out.append(a[r])
        l = l + 1
        r = r - 1
    if l == r:
        out.append(a[l])

f([None, 1, 3, 4, 6, 8, 9, 12])
computed = ", ".join(str(v) for v in out)
items = ["1, 12, 3, 9, 4, 8", "1, 12, 3, 9, 4, 8, 6, 6", "12, 1, 9, 3, 8, 4, 6", "1, 12, 3, 9, 4, 8, 6"]
kana = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": k, "text": t, "matches": t == computed} for k, t in zip(kana, items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0084", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
