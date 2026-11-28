"""
sns-0018（昇順かどうかを確かめる再帰）の検証用プログラム。
擬似言語の関数 ok の空欄に，選択肢の式を1つずつ入れて動かし，
「先頭 n 個が昇順（等しい値が続いてもよい）なら true，そうでなければ false」を
いろいろな入力で正しく返すかを確かめる。
配列の要素番号は1から始まるので，list の先頭にダミーを置く。
範囲の外の要素番号を読んだときや，再帰が深くなりすぎたときは「誤り」とする。
"""
import json
import sys

sys.setrecursionlimit(200)  # 止まらない再帰を打ち切るための上限


def make_ok(blank):
    def ok(a, n):
        if n <= 1:
            return True
        if not (1 <= n - 1 <= len(a) - 1 and 1 <= n <= len(a) - 1):
            raise IndexError("範囲の外の要素番号")
        if a[n - 1] > a[n]:
            return False
        if blank == "ok(a, n)":
            return ok(a, n)
        if blank == "ok(a, n − 1)":
            return ok(a, n - 1)
        if blank == "ok(a, n + 1)":
            return ok(a, n + 1)
        if blank == "true":
            return True
    return ok


def expected(arr, n):
    return all(arr[k] <= arr[k + 1] for k in range(n - 1))


cases = [
    ([5], 1),
    ([1, 2, 3, 4, 5], 5),
    ([1, 1, 1], 3),
    ([3, 1, 2], 3),
    ([1, 3, 2, 4], 4),
    ([2, 1, 3, 4], 4),
    ([1, 2, 3, 0], 3),
    ([1, 2, 3, 0], 4),
    ([4, 3], 2),
    ([2, 2], 2),
]

choices = ["ア", "イ", "ウ", "エ"]
texts = ["ok(a, n)", "ok(a, n − 1)", "ok(a, n + 1)", "true"]
options = []
for ch, t in zip(choices, texts):
    ok = make_ok(t)
    good = True
    for arr, n in cases:
        try:
            r = ok([None] + arr, n)
        except (RecursionError, IndexError):
            good = False
            break
        if r != expected(arr, n):
            good = False
            break
    options.append({"choice": ch, "text": t, "matches": good})

matched = [o for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0018",
    "language": "python",
    "computed": matched[0]["text"] if len(matched) == 1 else "",
    "answer": matched[0]["choice"] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
