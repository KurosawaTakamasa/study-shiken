"""
sns-0044 の検証：大きい順（降順）に並んだ配列の二分探索。
空欄 {{}} に4つの選択肢の式を1つずつ入れて動かし、
「x があればその要素番号、なければ 0 を返す」動きをするかを、複数の入力で確かめる。
配列の要素番号は 1 から始まるので、Python の list の先頭に番兵（None）を置いて合わせる。
"""
import json

OPTIONS = [
    ("ア", "a[m] < x", lambda a, m, x: a[m] < x),
    ("イ", "a[m] ≦ x", lambda a, m, x: a[m] <= x),
    ("ウ", "a[m] ≧ x", lambda a, m, x: a[m] >= x),
    ("エ", "a[m] > x", lambda a, m, x: a[m] > x),
]


def f(a1, x, cond):
    a = [None] + a1  # 1 から始まる番号に合わせる
    lo = 1
    hi = len(a1)
    steps = 0
    while lo <= hi:
        steps += 1
        if steps > 1000:
            raise RuntimeError("止まらない")
        m = (lo + hi) // 2
        if cond(a, m, x):
            lo = m + 1
        elif a[m] == x:
            return m
        else:
            hi = m - 1
    return 0


def correct(a1, x, r):
    # 正しい結果か：x があれば a[r] = x、なければ 0
    if x in a1:
        return r != 0 and a1[r - 1] == x
    return r == 0


tests = []
arrays = [[9], [9, 7], [9, 7, 5, 3, 1], [10, 8, 6, 4, 2, 0], [50, 40, 30, 20, 10, 5, 1]]
for arr in arrays:
    for x in sorted(set(arr) | {arr[0] + 1, arr[-1] - 1} | {v + 1 for v in arr}):
        tests.append((arr, x))

options = []
ok_list = []
for ch, text, cond in OPTIONS:
    ok = True
    for arr, x in tests:
        try:
            r = f(arr, x, cond)
        except Exception:
            ok = False
            break
        if not correct(arr, x, r):
            ok = False
            break
    options.append({"choice": ch, "text": text, "matches": ok})
    if ok:
        ok_list.append((ch, text))

result = {
    "questionId": "sns-0044",
    "language": "python",
    "computed": ok_list[0][1] if len(ok_list) == 1 else "",
    "answer": ok_list[0][0] if len(ok_list) == 1 else None,
    "options": options,
    "notes": "",
}
print(json.dumps(result, ensure_ascii=False))
