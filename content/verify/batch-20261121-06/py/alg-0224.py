# alg-0224：トライ木への登録と，同じ書き出しの単語の数。空欄 a と cnt 更新の位置 b を入れて実行する。
from pseudo import Array, Array2D, report

WORDS = ["card", "care", "cat", "car", "cot"]
code = lambda ch: ord(ch) - ord("a") + 1

def make(a, pos):
    st = {"nodeCount": 1}
    child = Array2D.of_size(100, 26, fill=0)
    cnt = Array.of_length(100, fill=0)
    def add(w):
        v = 1
        for i in range(1, len(w) + 1):
            c = code(w[i - 1])
            if a(child[v, c]):
                st["nodeCount"] += 1
                child[v, c] = st["nodeCount"]
            if pos == "α": cnt[v] = cnt[v] + 1
            v = child[v, c]
            if pos == "β": cnt[v] = cnt[v] + 1
        if pos == "γ": cnt[v] = cnt[v] + 1
    def countPrefix(p):
        v = 1
        for i in range(1, len(p) + 1):
            c = code(p[i - 1])
            if child[v, c] == 0:
                return 0
            v = child[v, c]
        return cnt[v]
    return add, countPrefix, st

A_EQ = lambda x: x == 0
A_NE = lambda x: x != 0
OPTIONS = {
    "ア": (A_EQ, "γ", 9, 1), "イ": (A_EQ, "α", 9, 2), "ウ": (A_EQ, "β", 18, 3),
    "エ": (A_EQ, "β", 9, 3), "オ": (A_EQ, "β", 8, 3), "カ": (A_NE, "β", 9, 3),
}
PREFIXES = ["c", "ca", "car", "card", "co", "cot", "cat", "x", "cart"]
correct, notes = [], {}
for mark, (a, pos, c, d) in OPTIONS.items():
    try:
        add, cp, st = make(a, pos)
        for w in WORDS:
            add(w)
        got = cp("car")
        expected = {p: sum(1 for w in WORDS if w.startswith(p)) for p in PREFIXES}
        actual = {p: cp(p) for p in PREFIXES}
        right = expected == actual
        ok = right and st["nodeCount"] == c and got == d
        notes[mark] = f"nodeCount={st['nodeCount']}，countPrefix(\"car\")={got}（選択肢 c={c} d={d}），各接頭辞の数が正しいか：{right} {actual}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
