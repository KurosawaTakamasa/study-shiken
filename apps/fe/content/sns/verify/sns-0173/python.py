# sns-0173 の検証：手続 transpose の空欄に選択肢の式を1つずつ入れて動かし、
# n 行 n 列の配列が転置（行と列の入替え）されるかを、複数の入力で確かめる。
# 擬似言語の配列は要素番号が1から始まるので、0行目・0列目はダミーにする。
import json
import random


def transpose(a, n, start):
    for i in range(1, n + 1):
        for j in range(start(i, n), n + 1):
            t = a[i][j]
            a[i][j] = a[j][i]
            a[j][i] = t


def make(n, rnd):
    return [[None] * (n + 1)] + [[None] + [rnd.randint(-99, 99) for _ in range(n)] for _ in range(n)]


blanks = [
    ("ア", "i + 1", lambda i, n: i + 1),
    ("イ", "1", lambda i, n: 1),
    ("ウ", "n", lambda i, n: n),
    ("エ", "n − i", lambda i, n: n - i),
]

rnd = random.Random(0)
inputs = []
for n in [3, 4, 5, 6, 7]:
    for _ in range(3):
        inputs.append((n, make(n, rnd)))
# 値が互いに異なる、要素の位置が分かる配列も加える
for n in [3, 4, 5]:
    inputs.append((n, [[None] * (n + 1)] + [[None] + [10 * r + c for c in range(1, n + 1)] for r in range(1, n + 1)]))

options = []
for ch, text, start in blanks:
    ok = True
    for n, a in inputs:
        b = [row[:] for row in a]
        transpose(b, n, start)
        expected = all(b[r][c] == a[c][r] for r in range(1, n + 1) for c in range(1, n + 1))
        if not expected:
            ok = False
            break
    options.append({"choice": ch, "text": text, "matches": ok})

hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0173", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else ",".join(o["text"] for o in hits),
                  "answer": hits[0]["choice"] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
