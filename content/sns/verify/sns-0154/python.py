# sns-0154（配列の前半と後半の入替え）の検証：swapHalf を Python に書き直して実行する
import json

def swapHalf(a):  # a は 1 始まりにするため a[0] をダミーにする
    n = len(a) - 1
    h = n // 2
    for i in range(1, h + 1):
        t = a[i]
        a[i] = a[i + n - h]
        a[i + n - h] = t

a = [None, 1, 2, 3, 4, 5, 6, 7]
swapHalf(a)
computed = "{" + ", ".join(str(v) for v in a[1:]) + "}"
items = ["{4, 5, 6, 1, 2, 3, 7}", "{5, 6, 7, 4, 1, 2, 3}", "{4, 5, 6, 7, 1, 2, 3}", "{7, 6, 5, 4, 3, 2, 1}"]
kana = ["ア", "イ", "ウ", "エ", "オ"]
opts = [{"choice": kana[k], "text": t, "matches": t == computed} for k, t in enumerate(items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0154", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
