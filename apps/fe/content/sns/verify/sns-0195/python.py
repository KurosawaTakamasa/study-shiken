# sns-0195 の検証：差の配列を使った区間への一括加算を、擬似言語どおりに Python に書き直して実行する。
import json

# 大域変数 d（擬似言語の d[1]〜d[6] を、Python では d[0]〜d[5] に置く）
d = [0, 0, 0, 0, 0, 0]

def add(l, r, v):
    d[l - 1] = d[l - 1] + v
    if r < 6:
        d[r + 1 - 1] = d[r + 1 - 1] - v

def main():
    add(2, 4, 3)
    add(3, 6, 2)
    add(1, 2, 5)
    for i in range(2, 6 + 1):
        d[i - 1] = d[i - 1] + d[i - 1 - 1]

main()
computed = "{" + ", ".join(str(x).replace("-", "−") for x in d) + "}"
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{5, 3, −3, 0, −3, 0}", "{5, 3, 5, 2, 2, 2}", "{5, 8, 5, 5, 2, 2}", "{5, 8, 10, 10, 10, 10}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0195", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
