# sns-0030 の検証：関数 search を search({3, 8, 12, 17, 21, 26, 30}, 20) で呼び出し、
# ★の行（m ← (lo + hi) ÷ 2 の商）を実行する回数を数える。
# 擬似言語の配列は要素番号が 1 から始まるので、Python では a[0] を使わないダミーにして合わせる。
import json

count = 0


def search(a, x):
    global count
    lo = 1
    hi = len(a) - 1
    while lo <= hi:
        m = (lo + hi) // 2  # ★
        count += 1
        if a[m] == x:
            return m
        elif a[m] < x:
            lo = m + 1
        else:
            hi = m - 1
    return 0


search([None, 3, 8, 12, 17, 21, 26, 30], 20)
computed = str(count)
texts = [("ア", "2"), ("イ", "3"), ("ウ", "4"), ("エ", "7")]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in texts]
hits = [o for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0030",
    "language": "python",
    "computed": computed,
    "answer": hits[0]["choice"] if len(hits) == 1 else None,
    "options": options,
    "notes": "" if len(hits) == 1 else "当てはまる選択肢が1つに決まらない",
}, ensure_ascii=False))
