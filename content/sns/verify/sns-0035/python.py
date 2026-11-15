# sns-0035（2分木の葉の個数）の検証。leaf(1) を実行し，戻り値を選択肢と比べる。
import json

# 擬似言語の配列は1から。先頭に未使用の要素を置いて番号をそろえる。
l = [None, 2, 4, 0, 5, 7, 0, 0, 0]
r = [None, 3, 0, 0, 6, 8, 0, 0, 0]

def leaf(i):
    if i == 0:
        return 0
    elif l[i] == 0 and r[i] == 0:
        return 1
    return leaf(l[i]) + leaf(r[i])

computed = str(leaf(1))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["2", "3", "4", "8"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
m = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0035", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
