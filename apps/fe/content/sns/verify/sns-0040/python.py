# sns-0040 の検証：配列 v が昇順（同じ値が続いてもよい）なら true を返す関数 f の空欄に入る字句を、選択肢を1つずつ入れて確かめる。
import json


def make_f(cond):
    # cond(v, i) は擬似言語の要素番号（1 から）で受け取る。v は先頭にダミーを入れた list。
    def f(v):
        n = len(v) - 1
        for i in range(2, n + 1):
            if cond(v, i):
                return False
        return True
    return f


conds = {
    "ア": ("v[i − 1] < v[i]", lambda v, i: v[i - 1] < v[i]),
    "イ": ("v[i − 1] ≧ v[i]", lambda v, i: v[i - 1] >= v[i]),
    "ウ": ("v[1] > v[i]", lambda v, i: v[1] > v[i]),
    "エ": ("v[i − 1] > v[i]", lambda v, i: v[i - 1] > v[i]),
}

tests = [
    [5],
    [1, 2, 3, 4],
    [1, 1, 2, 2],
    [3, 3, 3],
    [4, 3],
    [1, 3, 2],
    [2, 5, 3, 6],
    [1, 2, 3, 0],
    [-5, 0, 0, 7],
    [9, 8, 7],
]


def expected(arr):
    return all(arr[k] <= arr[k + 1] for k in range(len(arr) - 1))


options = []
ok_list = []
for c, (text, cond) in conds.items():
    f = make_f(cond)
    ok = all(f([None] + t) == expected(t) for t in tests)
    options.append({"choice": c, "text": text, "matches": ok})
    if ok:
        ok_list.append(text)
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0040",
    "language": "python",
    "computed": " / ".join(ok_list),
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
