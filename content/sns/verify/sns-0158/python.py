# sns-0158（補間探索で最初に調べる位置）の検証：プログラムを実行して p を求める
import json

a = [None, 2, 5, 9, 14, 20, 30, 61, 80, 98]  # a[0] はダミー（1 始まり）
x = 30
lo = 1; hi = len(a) - 1
d = (x - a[lo]) * (hi - lo)
p = lo + (d // (a[hi] - a[lo]))
computed = str(p)
items = ["2", "3", "4", "5", "6"]
kana = ["ア", "イ", "ウ", "エ", "オ"]
opts = [{"choice": kana[k], "text": t, "matches": t == computed} for k, t in enumerate(items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0158", "language": "python", "computed": computed,
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
