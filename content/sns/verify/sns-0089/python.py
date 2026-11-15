# sns-0089（一つおきに要素を外すリスト）の検証。
# 擬似言語の手続 skip を1行ずつ Python に書き直して実行し、要素1からたどった val の並びを選択肢と比べる。
# 擬似言語の配列は要素番号1から始まるので、Python の list の先頭（番号0）にダミーを置いて番号をそろえる。
import json

val = [None, 10, 20, 30, 40, 50]
nxt = [None, 2, 3, 4, 5, 0]


def skip():
    p = 1
    loops = 0
    while p != 0 and nxt[p] != 0:  # and は左が偽なら右を計算しない（Python も同じ）
        nxt[p] = nxt[nxt[p]]
        p = nxt[p]
        loops += 1
        if loops > 1000:
            raise RuntimeError("止まらない")


skip()
seq = []
p = 1
while p != 0:
    seq.append(val[p])
    p = nxt[p]
computed = ", ".join(str(x) for x in seq)

choices = ["ア", "イ", "ウ", "エ"]
texts = ["10, 30, 50", "20, 40", "10, 30, 40, 50", "10, 30"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0089", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
