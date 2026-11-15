"""
sns-0058（山型の配列の頂上の位置）の検証。
擬似言語の関数 f を1行ずつ Python に書き直し，f({2, 5, 8, 12, 9, 4, 1}) の戻り値を求めて，
すべての選択肢と比べる。「÷ 2 の商」は切り捨ての整数の商なので // を使う。
繰返しには念のため回数の上限を付け，範囲の外の要素番号を読んでいないかも確かめる。
"""
import json


def f(a):
    lo = 1
    hi = len(a)
    steps = 0
    while lo < hi:
        steps += 1
        if steps > 1000:
            raise RuntimeError("止まらない繰返し")
        m = (lo + hi) // 2
        # a[m + 1] が範囲の外にならないことを確かめる（m < hi なので m + 1 <= hi）
        assert 1 <= m and m + 1 <= len(a)
        if a[m - 1] < a[m + 1 - 1]:
            lo = m + 1
        else:
            hi = m
    return lo


computed = str(f([2, 5, 8, 12, 9, 4, 1]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["3", "4", "7", "12"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0058",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
