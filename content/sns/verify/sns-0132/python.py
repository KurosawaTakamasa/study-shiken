# sns-0132（偶数と奇数の別の配列への振分け）の検証：関数 h を Python に1行ずつ書き直して実行する。
import json

def h(a):
    ev = []
    od = []
    # 擬似言語の配列は要素番号1から。Python の list は0からなので [i - 1] で読む
    for i in range(1, len(a) + 1):
        if a[i - 1] % 2 == 0:
            ev.append(a[i - 1])
        else:
            od.append(a[i - 1])
    for i in range(1, len(od) + 1):
        ev.append(od[i - 1])
    return ev

computed = "{" + ", ".join(str(x) for x in h([7, 4, 9, 2, 6, 3])) + "}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{2, 3, 4, 6, 7, 9}", "{7, 9, 3, 4, 2, 6}", "{4, 2, 3, 7, 9, 6}", "{4, 2, 6, 7, 9, 3}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0132", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
