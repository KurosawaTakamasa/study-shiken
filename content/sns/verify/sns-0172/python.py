# sns-0172 の検証：f({2, −3, 0, 5}, 3) で、i が 3 の繰返しを終えた直後の v を求め、すべての選択肢と比べる。
# 擬似言語の配列は要素番号が1から始まるので、先頭にダミーを置いて c[1] から使う。
import json

snap = {}


def f(c, x):
    v = c[1]
    for i in range(2, (len(c) - 1) + 1):
        v = v * x + c[i]
        snap[i] = v
    return v


f([None, 2, -3, 0, 5], 3)
computed = str(snap[3])
choices = ["ア", "イ", "ウ", "エ"]
texts = ["3", "14", "32", "9"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0172", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
