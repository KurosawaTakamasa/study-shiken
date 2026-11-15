# sns-0165 の検証：配列 a = {3, 8, 10, 15, 21} に手続 g を実行した後の a の内容を求める。
# 擬似言語の要素番号は1から始まるので、先頭にダミーの要素を置いて番号を合わせる。
import json


def g(a):
    # a[0] はダミー。要素数は len(a) - 1
    i = len(a) - 1
    while i >= 2:
        a[i] = a[i] - a[i - 1]
        i = i - 1


a = [None, 3, 8, 10, 15, 21]
g(a)
computed = "{" + ", ".join(str(x).replace("-", "−") for x in a[1:]) + "}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{3, 5, 2, 5, 6}", "{3, 5, 5, 10, 11}", "{0, 5, 2, 5, 6}", "{3, −5, −2, −5, −6}"]
options = [{"choice": ch, "text": tx, "matches": tx == computed} for ch, tx in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0165", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
