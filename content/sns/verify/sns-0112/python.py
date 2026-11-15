# sns-0112 の検証：f({7, 2, 9, 4, 6, 1}, 4) で、a の要素と x を比較する回数（2つの if の条件を評価した回数の合計）を数える。
# 擬似言語の配列は要素番号 1 から。Python では先頭に使わない要素を置いて、番号をそろえる。
import json

count = 0


def f(a, x):
    global count
    l = 1
    r = len(a) - 1  # aの要素数（先頭のダミーを除く）
    while l <= r:
        count += 1
        if a[l] == x:
            return l
        count += 1
        if a[r] == x:
            return r
        l = l + 1
        r = r - 1
    return 0


ret = f([None, 7, 2, 9, 4, 6, 1], 4)
computed = str(count)

choices = ["ア", "イ", "ウ", "エ"]
texts = ["3", "4", "5", "6"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0112",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
