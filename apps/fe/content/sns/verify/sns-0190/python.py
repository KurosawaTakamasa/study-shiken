"""
sns-0190 の検証：f({3, 1, 8, 2, 5, 1}) の戻り値（使われていない最小の番号）。
擬似言語の配列は要素番号1から始まるので、先頭にダミーを置いて 1 から使う。
"""
import json


def f(a_list):
    a = [None] + a_list
    used = [None] + [False] * 6
    i = 1
    while i <= len(a_list):
        if a[i] >= 1 and a[i] <= 6:
            used[a[i]] = True
        i += 1
    i = 1
    while i <= 6:
        if not used[i]:
            return i
        i += 1
    return 7


computed = str(f([3, 1, 8, 2, 5, 1]))
items = [("ア", "6"), ("イ", "4"), ("ウ", "9"), ("エ", "5")]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in items]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0190",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
