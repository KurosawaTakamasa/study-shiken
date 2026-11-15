# sns-0103 の検証：根以外のどの要素も親の値以下なら true を返す関数 f の空欄を、選択肢ごとに試す。
import json, random

choices = [
    ("ア", "i − 1", lambda i: i - 1),
    ("イ", "i × 2", lambda i: i * 2),
    ("ウ", "i ÷ 2 の商", lambda i: i // 2),
    ("エ", "(i + 1) ÷ 2 の商", lambda i: (i + 1) // 2),
]

class OutOfRange(Exception):
    pass

def f(a, expr):
    a = [None] + a
    n = len(a) - 1
    for i in range(2, n + 1):
        j = expr(i)
        if j < 1 or j > n:
            raise OutOfRange()
        if a[i] > a[j]:
            return False
    return True

def expected(a):
    return all(a[i - 1] <= a[i // 2 - 1] for i in range(2, len(a) + 1))

tests = [[9, 7, 8, 3, 5, 6], [9, 7, 8, 3, 8], [1], [5, 5], [5, 6], [9, 3, 8, 2, 1, 7],
         [10, 9, 2, 8, 7, 1, 1], [10, 2, 9, 1, 1, 8, 7]]
random.seed(1)
for _ in range(300):
    tests.append([random.randint(1, 10) for _ in range(random.randint(1, 9))])

options, ok = [], []
for c, text, expr in choices:
    try:
        m = all(f(a, expr) == expected(a) for a in tests)
    except OutOfRange:
        m = False
    options.append({"choice": c, "text": text, "matches": m})
    if m:
        ok.append(c)
print(json.dumps({"questionId": "sns-0103", "language": "python",
                  "computed": "i ÷ 2 の商" if ok == ["ウ"] else ",".join(ok),
                  "answer": ok[0] if len(ok) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
