# sns-0023 の検証：関数 boxes の空欄に各選択肢の式を入れて動かし，
# 「n 個の品物を1箱に k 個まで詰めるときに必要な箱の数」を返すかを確かめる。
import json
import math

candidates = {
    "ア": ("n ÷ k の商", lambda n, k: n // k),
    "イ": ("(n ÷ k の商) + 1", lambda n, k: (n // k) + 1),
    "ウ": ("(n + k − 1) ÷ k の商", lambda n, k: (n + k - 1) // k),
    "エ": ("(n + k) ÷ k の商", lambda n, k: (n + k) // k),
}

# 問題文の例と，自分で用意した入力（境界の値を含む）
cases = [(23, 5), (20, 5), (1, 1), (1, 5), (5, 5), (6, 5), (7, 1), (100, 3), (99, 3), (4, 7)]


def expected(n, k):
    return math.ceil(n / k)


options = []
for choice, (text, fn) in candidates.items():
    ok = all(fn(n, k) == expected(n, k) for n, k in cases)
    options.append({"choice": choice, "text": text, "matches": ok})

hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0023", "language": "python",
                  "computed": " / ".join(o["text"] for o in hits),
                  "answer": hits[0]["choice"] if len(hits) == 1 else None,
                  "options": options, "notes": ""}, ensure_ascii=False))
