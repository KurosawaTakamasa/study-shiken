# sns-0065 の検証：3ずつ減らす繰返しの出力（手続 proc が出力する値の並び）
import json

def proc():
    out = []
    s = 0
    i = 10
    while i >= 1:  # for (i を 10 から 1 まで 3 ずつ減らす)
        out.append(i)
        s = s + i
        i -= 3
    out.append(s)
    return out

computed = "，".join(str(x) for x in proc())
items = ["10，7，4，21", "10，7，4，1，12", "10，7，4，1，−2，20", "10，7，4，1，22"]
kana = ["ア", "イ", "ウ", "エ"]
options = [{"choice": k, "text": t, "matches": t.replace("−", "-") == computed} for k, t in zip(kana, items)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0065", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
