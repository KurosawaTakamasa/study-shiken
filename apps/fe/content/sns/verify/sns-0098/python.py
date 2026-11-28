"""
sns-0098（往復して両端を確定する整列の1往復）の検証です。
手続 shake を1行ずつ Python に書き直し、a = {5, 2, 7, 1, 6, 3} で実行した結果を、すべての選択肢と比べます。
要素番号は1から始まるので、先頭に None を置いて番号を合わせます。
"""
import json


def swap(a, i, j):
    """a[i] と a[j] の値を入れ替える。"""
    a[i], a[j] = a[j], a[i]


def shake(a):
    n = len(a) - 1                  # 整数型: i, n ← aの要素数（先頭の None は数えない）
    for i in range(1, n):           # for (i を 1 から n − 1 まで 1 ずつ増やす)
        if a[i] > a[i + 1]:
            swap(a, i, i + 1)
    for i in range(n - 2, 0, -1):   # for (i を n − 2 から 1 まで 1 ずつ減らす)
        if a[i] > a[i + 1]:
            swap(a, i, i + 1)


a = [None, 5, 2, 7, 1, 6, 3]
shake(a)
computed = "{" + ", ".join(str(v) for v in a[1:]) + "}"

choices = ["ア", "イ", "ウ", "エ"]
texts = ["{2, 5, 1, 6, 3, 7}", "{1, 2, 5, 3, 6, 7}", "{1, 2, 3, 5, 6, 7}", "{2, 1, 5, 3, 6, 7}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0098", "language": "python", "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options, "notes": "",
}, ensure_ascii=False))
