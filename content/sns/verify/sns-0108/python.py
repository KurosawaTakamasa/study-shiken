# sns-0108（1からnで欠けている番号）の検証。
# 擬似言語の関数 f を1行ずつ Python に書き直し、f({3, 1, 7, 2, 5, 4}, 7) の戻り値を求めて、
# すべての選択肢と比べる。配列の要素番号は1から始まるので、a[i] は Python の a[i - 1] にあたる。
import json


def f(a, n):
    s = n * (n + 1) // 2          # s ← n × (n + 1) ÷ 2 の商
    for i in range(1, len(a) + 1):  # i を 1 から aの要素数 まで
        s = s - a[i - 1]          # s ← s − a[i]
    return s


computed = str(f([3, 1, 7, 2, 5, 4], 7))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["−1", "3", "4", "6"]
options = []
for c, t in zip(choices, texts):
    options.append({"choice": c, "text": t, "matches": t.replace("−", "-") == computed})
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0108",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "" if len(hits) == 1 else "当てはまる選択肢が1つに決まらない",
}, ensure_ascii=False))
