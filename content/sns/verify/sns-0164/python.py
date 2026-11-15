# sns-0164 の検証：関数 f(22, 9) の戻り値（2つの整数でビットが異なる桁の数）を、擬似言語を1行ずつ書き直して求める。
import json


def f(a, b):
    c = 0
    while a > 0 or b > 0:
        if a % 2 != b % 2:
            c = c + 1
        a = a // 2
        b = b // 2
    return c


computed = str(f(22, 9))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["0", "1", "4", "5"]
options = [{"choice": ch, "text": tx, "matches": tx == computed} for ch, tx in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0164", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
