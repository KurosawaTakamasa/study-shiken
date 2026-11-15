"""
sns-0192 の検証：a[i] より左の和と右の和が等しい最初の i を返す関数 f の空欄（if の条件）。
選択肢の式を1つずつ空欄に入れて動かし、問題文の例と自分で用意した入力で確かめる。
擬似言語の配列は要素番号1から始まるので、先頭にダミーを置いて a[1] から使う。
"""
import json

OPTIONS = [
    ("ア", "left = total − left", lambda left, total, ai: left == total - left),
    ("イ", "left × 2 = total + a[i]", lambda left, total, ai: left * 2 == total + ai),
    ("ウ", "left = total − a[i]", lambda left, total, ai: left == total - ai),
    ("エ", "left = total − left − a[i]", lambda left, total, ai: left == total - left - ai),
]


def f(a_list, cond):
    a = [None] + a_list
    total = 0
    left = 0
    i = 1
    while i <= len(a_list):
        total = total + a[i]
        i += 1
    i = 1
    while i <= len(a_list):
        if cond(left, total, a[i]):
            return i
        left = left + a[i]
        i += 1
    return 0


def expected(a_list):
    for k in range(len(a_list)):
        if sum(a_list[:k]) == sum(a_list[k + 1:]):
            return k + 1
    return 0


TESTS = [
    [2, 5, 1, 4, 3],      # 問題文の例（3 を返す）
    [1, 2, 3],            # なし → 0
    [5],                  # 要素1個：左右とも0 → 1
    [0, 0, 0],            # 最初の位置 1
    [1, 7, 3, 6, 5, 6],   # 4
    [2, 1, -1],           # 1（右の和 0）
    [1, 1, 1, 1],         # なし → 0
    [3, 0, 3],            # 2
    [4, 2, 2],            # 1
]

options = []
matched = []
for choice, text, cond in OPTIONS:
    ok = all(f(t, cond) == expected(t) for t in TESTS)
    options.append({"choice": choice, "text": text, "matches": ok})
    if ok:
        matched.append(choice)

print(json.dumps({
    "questionId": "sns-0192",
    "language": "python",
    "computed": " / ".join(o["text"] for o in options if o["matches"]),
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
