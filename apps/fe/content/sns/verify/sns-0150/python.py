# sns-0150 の検証：席の行 r・列 c・1行の席数 w から通し番号を返す関数 seatNo の空欄に，選択肢の式を1つずつ入れて動かす。
import json

choices = [
    ("ア", "r × w + c", lambda r, c, w: r * w + c),
    ("イ", "(r − 1) × w + c", lambda r, c, w: (r - 1) * w + c),
    ("ウ", "(r − 1) × w + c − 1", lambda r, c, w: (r - 1) * w + c - 1),
    ("エ", "(c − 1) × w + r", lambda r, c, w: (c - 1) * w + r),
]

def expected(r, c, w):
    # 1行目の左端から順に番号を付けて数える（式を使わない正解）
    n = 0
    for rr in range(1, r + 1):
        for cc in range(1, w + 1):
            n += 1
            if rr == r and cc == c:
                return n

cases = [(2, 3, 6), (1, 1, 6), (1, 6, 6), (3, 6, 6), (5, 2, 4), (1, 1, 1), (4, 1, 3), (2, 7, 7), (3, 2, 5)]
opts = []
for k, text, fn in choices:
    def seatNo(r, c, w):
        return fn(r, c, w)
    ok = all(seatNo(r, c, w) == expected(r, c, w) for r, c, w in cases)
    opts.append({"choice": k, "text": text, "matches": ok})
m = [o for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0150", "language": "python",
                  "computed": " / ".join(o["text"] for o in m),
                  "answer": m[0]["choice"] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
