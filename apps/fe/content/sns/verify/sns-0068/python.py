# sns-0068 の検証：両隣より大きい要素の個数（f({3, 7, 7, 2, 5, 4, 9, 1, 8}) の戻り値）
import json

def f(a):
    # a[0] はダミー。要素番号を 1 から使うため
    cnt = 0
    n = len(a) - 1
    for i in range(2, n - 1 + 1):
        if a[i] > a[i - 1] and a[i] > a[i + 1]:
            cnt = cnt + 1
    return cnt

computed = str(f([None, 3, 7, 7, 2, 5, 4, 9, 1, 8]))
items = ["2", "3", "4", "5"]
kana = ["ア", "イ", "ウ", "エ"]
options = [{"choice": k, "text": t, "matches": t == computed} for k, t in zip(kana, items)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0068", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
