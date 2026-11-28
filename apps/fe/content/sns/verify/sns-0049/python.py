"""
sns-0049（2分探索木の探索で通る節）の検証。
擬似言語の手続 search を1行ずつ Python に書き直し、search(45, 1) が出力する値の並びを求めて、
すべての選択肢と比べる。擬似言語の配列は要素番号が1から始まるので、先頭にダミーの None を置いてそろえる。
"""
import json

out = []


def search(x, p):
    # 要素番号を1から使うため、0番目にダミーを入れる
    v = [None, 50, 30, 70, 20, 40, 80]
    l = [None, 2, 4, 0, 0, 0, 0]
    r = [None, 3, 5, 6, 0, 0, 0]
    guard = 0
    while p != 0:
        guard += 1
        if guard > 1000:
            raise RuntimeError("止まらない")
        out.append(v[p])
        if x == v[p]:
            return
        elif x < v[p]:
            p = l[p]
        else:
            p = r[p]


search(45, 1)
computed = "，".join(str(a) for a in out)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["50，30，40", "50，30", "50，30，20", "50，70，80"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0049",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
