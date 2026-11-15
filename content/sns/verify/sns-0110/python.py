# sns-0110 の検証：put(40), put(70), put(55), put(70), put(30), put(62) の後の top[1]〜top[3] を求める。
# 擬似言語の配列は要素番号 1 から。Python では先頭に使わない要素を置いて、番号をそろえる。
import json

top = [None, 0, 0, 0]  # top[1]〜top[3] を使う


def put(x):
    if x > top[3]:
        top[3] = x
        j = 3
        # for (j を 3 から 2 まで 1 ずつ減らす)
        while j >= 2:
            if top[j] > top[j - 1]:
                w = top[j]
                top[j] = top[j - 1]
                top[j - 1] = w
            j -= 1


for v in [40, 70, 55, 70, 30, 62]:
    put(v)

computed = ", ".join(str(top[k]) for k in range(1, 4))

choices = ["ア", "イ", "ウ", "エ"]
texts = ["70, 62, 55", "70, 70, 62", "70, 30, 62", "62, 70, 70"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0110",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
