# sns-0142（掛け算の結果の一の位だけを追う）の検証。
# 擬似言語の手続 proc を1行ずつ Python に書き直し、出力される値を順に集めて、すべての選択肢と比べる。
# 「整数型: i, d ← 1」は、d を 1 で初期化する宣言として扱う。
import json

out = []


def proc():
    i = None
    d = 1
    for i in range(1, 5 + 1):
        d = (d * 7) % 10
        out.append(d)


proc()
computed = ", ".join(str(x) for x in out)
options = ["1, 7, 9, 3, 1", "7, 9, 3, 1, 7", "7, 49, 343, 2401, 16807", "8, 5, 2, 9, 6"]
marks = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": m, "text": t, "matches": t == computed} for m, t in zip(marks, options)]
hits = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0142", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": opts,
                  "notes": ""}, ensure_ascii=False))
