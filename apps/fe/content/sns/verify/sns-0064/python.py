# sns-0064 の検証：論理型の変数への比較結果の代入（手続 proc 実行後の p, q, r）
import json

def proc():
    a, b, c = 5, 8, 5
    p = (a < b)
    q = (a == c) and not p
    r = p or q
    return p, q, r

def fmt(v):
    return "true" if v else "false"

p, q, r = proc()
computed = "，".join(fmt(x) for x in (p, q, r))
items = ["false，true，true", "true，false，false", "true，true，true", "true，false，true"]
kana = ["ア", "イ", "ウ", "エ"]
options = [{"choice": k, "text": t, "matches": t == computed} for k, t in zip(kana, items)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0064", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
