# sns-0012（桁の重みを2倍にしながら10進数に直す）の検証。
# 選択肢の式を1つずつ空欄に入れて動かし、2進数を正しく10進数に直すかを複数の入力で確かめる。
import json

def f(b, blank):
    # 擬似言語の配列は要素番号1から。Python では b[i - 1] で読む。
    v = 0
    w = 1
    for i in range(1, len(b) + 1):
        v = v + b[i - 1] * w
        v, w = blank(v, w)
    return v

blanks = [
    ("w ← w + 2", lambda v, w: (v, w + 2)),
    ("w ← w × w", lambda v, w: (v, w * w)),
    ("v ← v × 2", lambda v, w: (v * 2, w)),
    ("w ← w × 2", lambda v, w: (v, w * 2)),
]
tests = [[1, 0, 0, 1], [0], [1], [0, 1], [1, 1, 1, 1], [0, 0, 0, 1, 1], [1, 0, 1, 0, 1, 1, 0, 1]]

def expected(b):
    return sum(d * (2 ** k) for k, d in enumerate(b))

options = []
for c, (text, blank) in zip("アイウエ", blanks):
    ok = all(f(t, blank) == expected(t) for t in tests)
    options.append({"choice": c, "text": text, "matches": ok})
hit = [o["choice"] for o in options if o["matches"]]
computed = " / ".join(o["text"] for o in options if o["matches"])
print(json.dumps({"questionId": "sns-0012", "language": "python", "computed": computed,
                  "answer": hit[0] if len(hit) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
