# sns-0145（小・大・小と交互になる並べ替え）の検証。
# 擬似言語の手続 zigzag を1行ずつ Python に書き直し、繰返しが終わった直後の配列 a を選択肢と比べる。
# 擬似言語の配列は要素番号が1から始まるので、先頭にダミーを置いて番号を合わせる。
import json


def zigzag(a):
    n = len(a) - 1  # a[0] はダミー
    for i in range(1, n - 1 + 1):
        if (i % 2 == 1 and a[i] > a[i + 1]) or (i % 2 == 0 and a[i] < a[i + 1]):
            t = a[i]
            a[i] = a[i + 1]
            a[i + 1] = t


a = [None, 4, 9, 6, 2, 7, 5]
zigzag(a)
computed = "{" + ", ".join(str(v) for v in a[1:]) + "}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{4, 9, 2, 7, 5, 6}", "{9, 4, 6, 2, 7, 5}", "{2, 4, 5, 6, 7, 9}", "{4, 9, 2, 7, 6, 5}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0145", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options,
                  "notes": ""}, ensure_ascii=False))
