# alg-0224：文字ごとに枝分かれする木（トライ）。空欄 a（新しい節を作る条件）と b（cnt を更新する位置 α・β・γ）を
# 当てはめて add を実行し、nodeCount（c）と countPrefix("car")（d）、及び countPrefix が定義どおりの数を返すかを確かめる。
from pseudo import Array, Array2D, report

def code(ch):
    return ord(ch) - ord("a") + 1

def build(words, cond_a, pos):
    child = Array2D.of_size(60, 26, fill=0)
    cnt = Array([0] * 60)
    st = {"nodeCount": 1}
    def add(w):
        v = 1
        for i in range(1, len(w) + 1):
            c = code(w[i - 1])
            if cond_a(child, v, c):
                st["nodeCount"] += 1
                child[v, c] = st["nodeCount"]
            if pos == "α": cnt[v] += 1
            v = child[v, c]
            if v == 0:
                raise RuntimeError("子の節がない（番号 0）へ進んだ")
            if pos == "β": cnt[v] += 1
        if pos == "γ": cnt[v] += 1
    def countPrefix(p):
        v = 1
        for i in range(1, len(p) + 1):
            c = code(p[i - 1])
            if child[v, c] == 0:
                return 0
            v = child[v, c]
        return cnt[v]
    for w in words:
        add(w)
    return st["nodeCount"], countPrefix

WORDS = ["card", "care", "cat", "car", "cot"]
PREFIXES = ["c", "ca", "car", "card", "care", "cat", "co", "cot", "x", "cb", "cars"]
def truth(p): return sum(1 for w in WORDS if w.startswith(p))

A_EQ = lambda child, v, c: child[v, c] == 0
A_NE = lambda child, v, c: child[v, c] != 0
OPTIONS = {
    "ア": (A_EQ, "γ", 9, 1),
    "イ": (A_EQ, "α", 9, 2),
    "ウ": (A_EQ, "β", 18, 3),
    "エ": (A_EQ, "β", 9, 3),
    "オ": (A_EQ, "β", 8, 3),
    "カ": (A_NE, "β", 9, 3),
}
correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    try:
        nc, cp = build(WORDS, a, b)
        got_d = cp("car")
        all_ok = all(cp(p) == truth(p) for p in PREFIXES)
        ok = all_ok and nc == c and got_d == d
        notes[mark] = f"nodeCount={nc}、countPrefix(\"car\")={got_d}（選択肢 c={c} d={d}）／接頭辞 {len(PREFIXES)} 個で定義どおり={all_ok}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
