# sns-0155（右から3桁ごとの区切り記号）の検証：選択肢の式を空欄に入れて全部動かす
import json

def putComma(s, cond):  # s は 1 始まりにするため s[0] をダミーにする
    out = ""
    n = len(s) - 1
    for i in range(1, n + 1):
        out += s[i]
        if cond(i, n):
            out += ","
    return out

conds = [
    ("i mod 3 = 0", lambda i, n: i % 3 == 0),
    ("(n − i) mod 3 = 0", lambda i, n: (n - i) % 3 == 0),
    ("i < n and (n − i) mod 3 = 0", lambda i, n: i < n and (n - i) % 3 == 0),
    ("i < n and (n − i) mod 3 = 1", lambda i, n: i < n and (n - i) % 3 == 1),
]

def expected(digits):
    return "{:,}".format(int(digits))

tests = ["1234567", "1", "12", "123", "1234", "123456", "12345678", "999999999", "1000"]
kana = ["ア", "イ", "ウ", "エ"]
opts = []
for k, (text, c) in enumerate(conds):
    ok = all(putComma([None] + list(t), c) == expected(t) for t in tests)
    opts.append({"choice": kana[k], "text": text, "matches": ok})
m = [o for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0155", "language": "python",
                  "computed": m[0]["text"] if len(m) == 1 else "",
                  "answer": m[0]["choice"] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
