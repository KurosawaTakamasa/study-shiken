# sns-0108（1からnで欠けている番号）の検証。
# 擬似言語の関数 f を1行ずつ Python に書き直す。要素番号は1から始まるので，先頭にダミーを置いて合わせる。
import json


def f(a, n):
    s = n * (n + 1) // 2
    for i in range(1, len(a) - 1 + 1):  # a[0] はダミーなので要素数は len(a) - 1
        s = s - a[i]
    return s


computed = str(f([None, 3, 1, 7, 2, 5, 4], 7))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["−1", "3", "4", "6"]
options = [{"choice": c, "text": x, "matches": x.replace("−", "-") == computed} for c, x in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0108", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
