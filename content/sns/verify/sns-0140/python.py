# sns-0140（輪になって数えて一人ずつ抜ける）の検証。
# 擬似言語の関数 f を1行ずつ Python に書き直し、f(3) の戻り値を求めて、すべての選択肢と比べる。
# 要素番号は1から始まるので、配列 a は先頭に使わない要素を1つ置いて、a[1]〜a[5] を使う。
import json


def f(k):
    a = [None, 1, 1, 1, 1, 1]
    i = 0
    c = 0
    rest = 5
    guard = 0  # 止まらない繰返しを防ぐための上限
    while rest > 0:
        guard += 1
        if guard > 10000:
            raise RuntimeError("繰返しが止まらない")
        i = (i % 5) + 1
        c = c + a[i]
        if c == k:
            a[i] = 0
            c = 0
            rest = rest - 1
    return i


computed = str(f(3))
options = ["2", "5", "3", "4"]
marks = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": m, "text": t, "matches": t == computed} for m, t in zip(marks, options)]
hits = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0140", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": opts,
                  "notes": ""}, ensure_ascii=False))
