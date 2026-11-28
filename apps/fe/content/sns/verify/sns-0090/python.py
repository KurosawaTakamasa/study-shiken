# sns-0090（辺の一覧から求める各頂点の次数）の検証。
# 擬似言語の手続 deg を1行ずつ Python に書き直して実行し、配列 d の値を選択肢と比べる。
# 擬似言語の配列は要素番号1から始まるので、Python の list の先頭（番号0）にダミーを置いて番号をそろえる。
import json

u = [None, 1, 1, 2, 3, 3]
v = [None, 2, 3, 3, 4, 5]
d = [None, 0, 0, 0, 0, 0]


def deg():
    for i in range(1, (len(u) - 1) + 1):  # i を 1 から uの要素数 まで
        d[u[i]] = d[u[i]] + 1
        d[v[i]] = d[v[i]] + 1


deg()
computed = "{" + ", ".join(str(x) for x in d[1:]) + "}"

choices = ["ア", "イ", "ウ", "エ"]
texts = ["{2, 1, 2, 0, 0}", "{2, 2, 4, 1, 1}", "{0, 1, 2, 1, 1}", "{3, 3, 5, 2, 2}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0090", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
