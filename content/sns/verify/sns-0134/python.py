# sns-0134 の検証：ノームソートの手続 sort の空欄に、各選択肢を入れて動かし、昇順に整列するかを確かめる。
import json, itertools, random

OPTIONS = [("ア", "p + 1"), ("イ", "p − 1"), ("ウ", "p"), ("エ", "aの要素数")]

def sort(a, opt, limit=100000):
    # a は 1 始まりにするため先頭にダミーを置く
    p = 2
    steps = 0
    while p <= len(a) - 1:
        steps += 1
        if steps > limit:
            raise RuntimeError("止まらない")
        if p == 1:
            p = 2
        elif a[p - 1] <= a[p]:
            p = p + 1
        else:
            a[p - 1], a[p] = a[p], a[p - 1]
            if opt == "ア": p = p + 1
            elif opt == "イ": p = p - 1
            elif opt == "ウ": p = p
            else: p = len(a) - 1

tests = [[], [1], [2, 1], [1, 2], [3, 3, 3], [5, 4, 3, 2, 1], [1, 2, 3, 4, 5], [3, 1, 2, 3, 1], [-1, 0, -5, 7]]
tests += [list(t) for t in itertools.permutations([1, 2, 3, 4])]
random.seed(0)
tests += [[random.randint(-5, 5) for _ in range(random.randint(0, 8))] for _ in range(200)]

options = []
for ch, text in OPTIONS:
    ok = True
    for t in tests:
        a = [None] + list(t)
        try:
            sort(a, ch)
        except RuntimeError:
            ok = False; break
        if a[1:] != sorted(t):
            ok = False; break
    options.append({"choice": ch, "text": text, "matches": ok})
m = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0134", "language": "python",
                  "computed": m[0]["text"] if len(m) == 1 else ",".join(o["text"] for o in m),
                  "answer": m[0]["choice"] if len(m) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
