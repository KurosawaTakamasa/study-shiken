"""
sns-0017（初めて前より小さくなる位置）の検証用プログラム。
擬似言語の関数 f を1行ずつ Python に書き直し，
f({3, 5, 5, 8, 6, 9, 2}) の戻り値を求めて，選択肢と比べる。
配列の要素番号は1から始まるので，list の先頭にダミーを置いて番号を合わせる。
"""
import json


def f(a):
    n = len(a) - 1  # aの要素数（a[0] はダミー）
    for i in range(2, n + 1):
        if a[i] < a[i - 1]:
            return i
    return 0


computed = str(f([None, 3, 5, 5, 8, 6, 9, 2]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["3", "4", "5", "7"]
options = [{"choice": ch, "text": t, "matches": t == computed} for ch, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0017",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
