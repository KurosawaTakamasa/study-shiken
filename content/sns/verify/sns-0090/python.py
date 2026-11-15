# sns-0090（辺の一覧から求める各頂点の次数）の検証：手続 deg を1行ずつ Python に書き直して実行し，全選択肢を判定する。
import json


def deg():
    u = [None, 1, 1, 2, 3, 3]  # 要素番号は1から
    v = [None, 2, 3, 3, 4, 5]
    d = [None, 0, 0, 0, 0, 0]
    for i in range(1, len(u) - 1 + 1):
        d[u[i]] = d[u[i]] + 1
        d[v[i]] = d[v[i]] + 1
    return d


d = deg()
computed = "{" + ", ".join(str(x) for x in d[1:]) + "}"
items = ["{2, 1, 2, 0, 0}", "{2, 2, 4, 1, 1}", "{0, 1, 2, 1, 1}", "{3, 3, 5, 2, 2}"]
marks = ["ア", "イ", "ウ", "エ"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(marks, items)]
hit = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0090", "language": "python", "computed": computed,
                  "answer": hit[0] if len(hit) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
