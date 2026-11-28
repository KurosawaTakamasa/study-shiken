# sns-0157（3種類の値を1回の走査で三つに分ける）の検証：sort3 を実行し swap の呼出し回数を数える
import json

count = 0

def swap(a, i, j):
    global count
    count += 1
    a[i], a[j] = a[j], a[i]

def sort3(a):  # a[0] はダミー（1 始まり）
    lo = 1; mid = 1; hi = len(a) - 1
    while mid <= hi:
        if a[mid] == 0:
            swap(a, lo, mid)
            lo = lo + 1
            mid = mid + 1
        elif a[mid] == 2:
            swap(a, mid, hi)
            hi = hi - 1
        else:
            mid = mid + 1

a = [None, 2, 0, 1, 2, 0, 1, 0]
sort3(a)
computed = str(count)
items = ["3", "4", "5", "7"]
kana = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": kana[k], "text": t, "matches": t == computed} for k, t in enumerate(items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0157", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
