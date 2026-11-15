# sns-0020 の検証：配列 val・nxt で表したリストをたどり，出力される順を求める。
# 擬似言語の配列は要素番号1から。Python では先頭にダミーを置いて番号を合わせる。
import json


def proc():
    out = []
    val = [None, 20, 40, 10, 30]
    nxt = [None, 3, 0, 4, 2]
    p = 1
    steps = 0
    while p != 0:
        out.append(val[p])  # val[p] を出力する
        p = nxt[p]
        steps += 1
        if steps > 100:
            raise RuntimeError("止まらない")
    return out


computed = " ".join(str(v) for v in proc())
choices = ["ア", "イ", "ウ", "エ"]
texts = ["20 40 10 30", "1 3 4 2", "3 4 2 0", "20 10 30 40"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0020", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
