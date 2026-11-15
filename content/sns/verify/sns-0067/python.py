# sns-0067 の検証：8ビットの値を符号付きの整数として読む関数 f の空欄
# 選択肢の式を1つずつ空欄に入れて、0〜255 のすべての v で期待値（2の補数としての値）と一致するかを調べる。
import json

def make_f(expr):
    def f(v):
        if v >= 128:
            return expr(v)
        return v
    return f

def expected(v):
    return v - 256 if v & 0x80 else v

items = ["v − 255", "128 − v", "v − 256", "127 − v"]
exprs = [lambda v: v - 255, lambda v: 128 - v, lambda v: v - 256, lambda v: 127 - v]
kana = ["ア", "イ", "ウ", "エ"]
tests = list(range(256))  # 境界 0, 127, 128, 255 を含む全入力
options = []
for k, t, e in zip(kana, items, exprs):
    f = make_f(e)
    ok = all(f(v) == expected(v) for v in tests) and f(255) == -1 and f(128) == -128
    options.append({"choice": k, "text": t, "matches": ok})
hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0067", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else "",
                  "answer": hits[0]["choice"] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
