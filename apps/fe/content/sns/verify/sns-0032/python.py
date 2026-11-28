# sns-0032 の検証：関数 f を f({6, 9, 3, 8, 11}, 4) で呼び出したときの戻り値を求める。
# 擬似言語の配列は要素番号が 1 から始まるので、Python では a[0] を使わないダミーにして合わせる。
import json


def f(a, n):
    if n == 1:
        return a[1]
    m = f(a, n - 1)
    if a[n] > m:
        return a[n]
    else:
        return m


computed = str(f([None, 6, 9, 3, 8, 11], 4))
texts = [("ア", "6"), ("イ", "8"), ("ウ", "9"), ("エ", "11")]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in texts]
hits = [o for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0032",
    "language": "python",
    "computed": computed,
    "answer": hits[0]["choice"] if len(hits) == 1 else None,
    "options": options,
    "notes": "" if len(hits) == 1 else "当てはまる選択肢が1つに決まらない",
}, ensure_ascii=False))
