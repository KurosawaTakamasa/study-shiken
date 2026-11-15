# sns-0118 の検証：関数 judge の空欄に選択肢の式を1つずつ入れ、
# 9 通りすべての手の組合せで「x の勝ち 1、負け 2、あいこ 0」を返すかを確かめる。
# 注にあるとおり、負の数の剰余は 0 以下（−1 mod 3 は −1）として計算する。
import json

def pmod(a, b):
    r = abs(a) % abs(b)
    return r if a >= 0 else -r

exprs = [
    lambda x, y: pmod(x - y + 3, 3),
    lambda x, y: pmod(y - x + 3, 3),
    lambda x, y: pmod(x + y, 3),
    lambda x, y: pmod(y - x, 3),
]
texts = ["(x − y + 3) mod 3", "(y − x + 3) mod 3", "(x + y) mod 3", "(y − x) mod 3"]
choices = ["ア", "イ", "ウ", "エ"]
beats = {(0, 1), (1, 2), (2, 0)}  # グーはチョキに、チョキはパーに、パーはグーに勝つ

def expected(x, y):
    if x == y:
        return 0
    return 1 if (x, y) in beats else 2

options = []
for c, t, e in zip(choices, texts, exprs):
    ok = all(e(x, y) == expected(x, y) for x in range(3) for y in range(3))
    options.append({"choice": c, "text": t, "matches": ok})
hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0118", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else "",
                  "answer": hits[0]["choice"] if len(hits) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
