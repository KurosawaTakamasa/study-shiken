# sns-0117 の検証：関数 next の空欄に選択肢の式を1つずつ入れ、
# 「k の次の当番（n の次は 1）」を返すかを、いろいろな n と k（境界 k=1, k=n を含む）で確かめる。
import json

def pmod(a, b):
    # 擬似言語の mod（この問題では負の数は出ない想定。念のため符号は被除数に合わせる）
    r = abs(a) % abs(b)
    return r if a >= 0 else -r

exprs = [
    lambda k, n: pmod(k, n) + 1,
    lambda k, n: pmod(k + 1, n),
    lambda k, n: pmod(k + 1, n) + 1,
    lambda k, n: pmod(k - 1, n) + 1,
]
texts = ["k mod n + 1", "(k + 1) mod n", "(k + 1) mod n + 1", "(k − 1) mod n + 1"]
choices = ["ア", "イ", "ウ", "エ"]
cases = [(k, n) for n in range(1, 9) for k in range(1, n + 1)]
options = []
for c, t, e in zip(choices, texts, exprs):
    ok = all(e(k, n) == (1 if k == n else k + 1) for k, n in cases)
    options.append({"choice": c, "text": t, "matches": ok})
hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0117", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else "",
                  "answer": hits[0]["choice"] if len(hits) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
