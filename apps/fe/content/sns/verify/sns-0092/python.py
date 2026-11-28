# sns-0092（三つの変数の値を順に回す）の検証：手続 rotate を1行ずつ Python に書き直して実行し，全選択肢を判定する。
import json


def rotate():
    a, b, c = 2, 5, 9
    t = None
    t = a
    a = b
    b = c
    c = t
    return a, b, c


a, b, c = rotate()
computed = f"a＝{a}，b＝{b}，c＝{c}"
items = ["a＝2，b＝5，c＝9", "a＝5，b＝9，c＝5", "a＝9，b＝2，c＝5", "a＝5，b＝9，c＝2"]
marks = ["ア", "イ", "ウ", "エ"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip(marks, items)]
hit = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0092", "language": "python", "computed": computed,
                  "answer": hit[0] if len(hit) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
