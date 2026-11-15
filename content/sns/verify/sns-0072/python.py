# sns-0072 の検証：関数 f（値 x が k 回目に現れた要素番号を返す。k 回現れなければ 0）の空欄に入る式を求める。
# 選択肢の式を1つずつ空欄に入れて動かし、素朴な方法で求めた正しい答えと、いくつもの入力で比べる。
# 擬似言語の配列は要素番号 1 から始まるので、Python の list の先頭に未使用の要素を置いて番号を合わせる。
import json

CONDS = {
    "c > k": lambda c, k, i: c > k,
    "c + 1 = k": lambda c, k, i: c + 1 == k,
    "i = k": lambda c, k, i: i == k,
    "c = k": lambda c, k, i: c == k,
}


def f(a, x, k, cond):
    c = 0
    i = 1
    while i <= len(a) - 1:  # aの要素数
        if a[i] == x:
            c = c + 1
            if cond(c, k, i):
                return i
        i += 1
    return 0


def expected(a, x, k):
    cnt = 0
    for idx in range(1, len(a)):
        if a[idx] == x:
            cnt += 1
            if cnt == k:
                return idx
    return 0


cases = [
    ([3, 5, 3, 7, 3], 3, 1),
    ([3, 5, 3, 7, 3], 3, 2),
    ([3, 5, 3, 7, 3], 3, 3),
    ([3, 5, 3, 7, 3], 3, 4),
    ([1, 2, 3], 9, 1),
    ([4], 4, 1),
    ([], 1, 1),
    ([2, 2, 2, 2], 2, 3),
    ([5, 1, 5, 1, 5, 1], 1, 2),
    ([1, 2, 1, 2], 2, 1),
]

choices = ["ア", "イ", "ウ", "エ"]
texts = ["c > k", "c + 1 = k", "i = k", "c = k"]
options = []
for c, t in zip(choices, texts):
    ok = all(f([None] + a, x, k, CONDS[t]) == expected([None] + a, x, k) for a, x, k in cases)
    options.append({"choice": c, "text": t, "matches": ok})
hits = [o["choice"] for o in options if o["matches"]]
computed = ", ".join(o["text"] for o in options if o["matches"])
print(json.dumps({"questionId": "sns-0072", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
