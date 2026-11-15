# sns-0089（一つおきに要素を外すリスト）の検証：手続 skip を1行ずつ Python に書き直して実行し，全選択肢を判定する。
import json

val = [None, 10, 20, 30, 40, 50]  # 要素番号は1から（0番目は使わない）


def skip():
    nxt = [None, 2, 3, 4, 5, 0]
    p = 1
    while p != 0 and nxt[p] != 0:
        nxt[p] = nxt[nxt[p]]
        p = nxt[p]
    return nxt


nxt = skip()
seq = []
p = 1
guard = 0
while p != 0 and guard < 100:
    seq.append(str(val[p]))
    p = nxt[p]
    guard += 1
computed = "，".join(seq)
items = ["10，30，50", "20，40", "10，30，40，50", "10，30"]
marks = ["ア", "イ", "ウ", "エ"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(marks, items)]
hit = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0089", "language": "python", "computed": computed,
                  "answer": hit[0] if len(hit) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
