# sns-0099 の検証：t 以下で最も大きい値を返す関数 f の空欄に入れる式を、選択肢ごとに試す。
import json, random

choices = [
    ("ア", "a[i] ≦ t", lambda a, i, t, best: a[i] <= t),
    ("イ", "a[i] ≦ t or a[i] > best", lambda a, i, t, best: a[i] <= t or a[i] > best),
    ("ウ", "a[i] ≦ t and a[i] > best", lambda a, i, t, best: a[i] <= t and a[i] > best),
    ("エ", "a[i] ≦ t and a[i] < best", lambda a, i, t, best: a[i] <= t and a[i] < best),
]

def f(a, t, cond):
    # a は 1 始まりにするため先頭にダミーを置く
    a = [None] + a
    best = -1
    for i in range(1, len(a)):
        if cond(a, i, t, best):
            best = a[i]
    return best

def expected(a, t):
    c = [x for x in a if x <= t]
    return max(c) if c else -1

tests = [([3, 8, 5, 2], 6), ([10, 20], 5), ([5], 5), ([1, 2, 3, 4], 4), ([4, 3, 2, 1], 3),
         ([7, 7, 7], 7), ([9, 1, 6, 4], 100), ([2, 9, 1], 1)]
random.seed(1)
for _ in range(300):
    tests.append(([random.randint(1, 20) for _ in range(random.randint(1, 8))], random.randint(0, 22)))

options, ok = [], []
for c, text, cond in choices:
    m = all(f(a, t, cond) == expected(a, t) for a, t in tests)
    options.append({"choice": c, "text": text, "matches": m})
    if m:
        ok.append(c)
print(json.dumps({"questionId": "sns-0099", "language": "python",
                  "computed": "a[i] ≦ t and a[i] > best" if ok == ["ウ"] else ",".join(ok),
                  "answer": ok[0] if len(ok) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
