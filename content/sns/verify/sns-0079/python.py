# sns-0079（三角形の種類の判定）の検証。
# 空欄に選択肢の式を1つずつ入れた関数 f を、a ≦ b ≦ c のすべての組（1〜12）で動かし、
# 「三角形でなければ 0、正三角形なら 3、正三角形ではない二等辺三角形なら 2、それ以外なら 1」を返すかを確かめる。
import json

OPTIONS = [
    ("ア", "a = b and b = c", lambda a, b, c: a == b and b == c),
    ("イ", "a = b", lambda a, b, c: a == b),
    ("ウ", "a = b or b = c", lambda a, b, c: a == b or b == c),
    ("エ", "a ≠ c", lambda a, b, c: a != c),
]


def make_f(cond):
    def f(a, b, c):
        if a + b <= c:
            return 0
        elif a == c:
            return 3
        elif cond(a, b, c):
            return 2
        else:
            return 1
    return f


def expected(a, b, c):
    if a + b <= c:
        return 0
    if a == b == c:
        return 3
    if a == b or b == c or a == c:
        return 2
    return 1


cases = [(a, b, c) for a in range(1, 13) for b in range(a, 13) for c in range(b, 13)]
# 問題文の例に相当する代表的な入力（境界を含む）も含まれている：(1,1,2) 三角形でない境界、(3,3,3)、(2,2,3)、(2,3,3)、(3,4,5)
options = []
ok = []
for ch, text, cond in OPTIONS:
    f = make_f(cond)
    m = all(f(a, b, c) == expected(a, b, c) for a, b, c in cases)
    options.append({"choice": ch, "text": text, "matches": m})
    if m:
        ok.append(ch)

result = {
    "questionId": "sns-0079",
    "language": "python",
    "computed": " / ".join(o["text"] for o in options if o["matches"]),
    "answer": ok[0] if len(ok) == 1 else None,
    "options": options,
    "notes": "" if len(ok) == 1 else "当てはまる選択肢が1つに決まらない",
}
print(json.dumps(result, ensure_ascii=False))
