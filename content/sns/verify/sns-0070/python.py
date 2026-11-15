# sns-0070 の検証：関数 f を f({48, 60, 62, 66, 72, 96}) で呼び出したときの戻り値を求める。
# 擬似言語の配列は要素番号 1 から始まるので、Python の list の先頭に未使用の要素を置いて番号を合わせる。
import json


def f(a):
    n = len(a) - 1  # aの要素数（先頭の未使用の要素は数えない）
    s = 0
    i = 2
    while i <= n - 1:
        s = s + a[i]
        i += 1
    return s // (n - 2)  # s ÷ (n − 2) の商


computed = str(f([None, 48, 60, 62, 66, 72, 96]))

choices = ["ア", "イ", "ウ", "エ"]
texts = ["52", "65", "67", "71"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0070", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
