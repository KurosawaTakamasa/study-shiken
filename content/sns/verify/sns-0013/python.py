# sns-0013（最小値と最大値の差）の検証。f({6, 3, 9, 4, 12, 5}) の戻り値を求める。
import json

def f(a):
    # 擬似言語の配列は要素番号1から。Python では a[i - 1] で読む。
    mn = a[1 - 1]
    mx = a[1 - 1]
    for i in range(2, len(a) + 1):
        if a[i - 1] < mn:
            mn = a[i - 1]
        elif a[i - 1] > mx:
            mx = a[i - 1]
    return mx - mn

computed = str(f([6, 3, 9, 4, 12, 5]))
items = ["1", "8", "9", "12"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip("アイウエ", items)]
hit = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0013", "language": "python", "computed": computed,
                  "answer": hit[0] if len(hit) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
