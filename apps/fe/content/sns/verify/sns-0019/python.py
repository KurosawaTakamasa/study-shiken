# sns-0019 の検証：手続 proc を実行した後のキュー q の内容（先頭から順）を求める。
# 擬似言語の配列は要素番号1から。Python の list は0からなので q[1] は q[0] に対応する。
import json


def proc():
    q = [3, 4, 5]
    for i in range(1, 4 + 1):
        x = q[0]          # x ← q[1]
        q.pop(0)          # qの先頭の要素を削除する
        if x % 2 == 1:
            q.append(x + 1)  # qの末尾 に x + 1 を追加する
    return q


q = proc()
computed = "{" + ", ".join(str(v) for v in q) + "}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{4}", "{4, 6}", "{6}", "{4, 6, 4}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0019", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
