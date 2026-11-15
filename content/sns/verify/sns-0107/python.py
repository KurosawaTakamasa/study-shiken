# sns-0107（2倍と半分を繰り返す掛け算）の検証。
# 空欄に選択肢の式を1つずつ入れたプログラムを動かし，複数の入力で a × b を返すかを確かめる。
import json

conds = [
    ("ア", "a mod 2 = 1", lambda a, b: a % 2 == 1),
    ("イ", "b mod 2 = 0", lambda a, b: b % 2 == 0),
    ("ウ", "b mod 2 = 1", lambda a, b: b % 2 == 1),
    ("エ", "b > 1", lambda a, b: b > 1),
]


def make_f(cond):
    def f(a, b):
        r = 0
        steps = 0
        while b > 0:
            steps += 1
            if steps > 10000:
                raise RuntimeError("止まらない")
            if cond(a, b):
                r = r + a
            a = a * 2
            b = b // 2
        return r
    return f


tests = [(6, 5), (0, 0), (0, 7), (7, 0), (1, 1), (3, 8), (13, 11), (5, 2), (9, 15), (100, 64), (12, 1)]
options = []
for c, text, cond in conds:
    f = make_f(cond)
    ok = True
    for a, b in tests:
        try:
            if f(a, b) != a * b:
                ok = False
        except Exception:
            ok = False
    options.append({"choice": c, "text": text, "matches": ok})
hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0107", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else "",
                  "answer": hits[0]["choice"] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
