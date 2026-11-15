# sns-0115 の検証：関数 check の空欄に選択肢の式を1つずつ入れて動かし、
# 「隣り合う頂点の間に辺がない最初の位置（なければ 0）」を返すかを、複数の入力で確かめる。
import json, random

def make_check(cond):
    def check(g, p):
        # g, p は要素番号 1 から（先頭に番兵を入れて 1 始まりにする）
        n = len(p) - 1
        for i in range(1, n - 1 + 1):
            if cond(g, p, i):
                return i
        return 0
    return check

conds = [
    lambda g, p, i: g[i][i + 1] == 0,
    lambda g, p, i: g[p[i]][p[i]] == 0,
    lambda g, p, i: g[p[i]][p[i + 1]] == 0,
    lambda g, p, i: g[p[i]][p[i + 1]] == 1,
]

def expected(g, p):
    n = len(p) - 1
    for i in range(1, n):
        if g[p[i]][p[i + 1]] == 0:
            return i
    return 0

def one(lst):  # 1 始まりにする
    return [None] + lst

def mat(rows):
    return one([one(r) for r in rows])

# 4 頂点：1-2, 2-3, 3-4 に辺（無向）
G1 = mat([[0,1,0,0],[1,0,1,0],[0,1,0,1],[0,0,1,0]])
cases = [
    (G1, one([1,2,3,4])),   # すべてつながる → 0
    (G1, one([1,3,4])),     # 1-3 なし → 1
    (G1, one([4,3,2,1])),   # 逆順でもつながる → 0
    (G1, one([1,2,4])),     # 2-4 なし → 2
    (G1, one([2])),         # 1 頂点 → 0（境界）
    (G1, one([2,1,2,3,1])), # 3-1 なし → 4
    (G1, one([3,3])),       # 自己ループなし → 1
]
random.seed(1)
for _ in range(200):
    v = random.randint(1, 5)
    rows = [[random.randint(0, 1) for _ in range(v)] for _ in range(v)]
    p = [random.randint(1, v) for _ in range(random.randint(1, 6))]
    cases.append((mat(rows), one(p)))

texts = ["g[i][i + 1] = 0", "g[p[i]][p[i]] = 0", "g[p[i]][p[i + 1]] = 0", "g[p[i]][p[i + 1]] = 1"]
choices = ["ア", "イ", "ウ", "エ"]
options = []
for c, t, cond in zip(choices, texts, conds):
    f = make_check(cond)
    ok = True
    for g, p in cases:
        try:
            if f(g, p) != expected(g, p):
                ok = False; break
        except Exception:
            ok = False; break
    options.append({"choice": c, "text": t, "matches": ok})
hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0115", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else "",
                  "answer": hits[0]["choice"] if len(hits) == 1 else None, "options": options, "notes": ""}, ensure_ascii=False))
