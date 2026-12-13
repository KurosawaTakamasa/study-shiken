# alg-0294：共通の書き出しの最長の長さ
from pseudo import Array, report

def prefixLen(w, a, b):
    m = len(w[1])
    for i in range(2, w.length + 1):
        j = 1
        while j <= a(m, w) and j <= len(w[i]) and w[1][j - 1] == w[i][j - 1]:
            j += 1
        m = b(j)
    return m

def expected(ws):
    m = 0
    while all(len(x) > m for x in ws) and len({x[m] for x in ws}) == 1:
        m += 1
    return m

CASES = [["station", "stay", "status"], ["a"], ["abc", "abd"], ["abc", "xyz"], ["abcd", "ab", "abcd"],
         ["abc", "ab", "abx"], ["abc", "abc"], ["abcd", "abc", "abcd"], ["ab", "abc"], ["zzz", "zz", "z", "zzzz"]]
A = {"m": lambda m, w: m, "len(w[1])": lambda m, w: len(w[1])}
B = {"j": lambda j: j, "j-1": lambda j: j - 1}
OPTIONS = {"ア": ("m", "j"), "イ": ("m", "j-1"), "ウ": ("len(w[1])", "j"), "エ": ("len(w[1])", "j-1")}
correct, notes = [], {}
for mk, (a, b) in OPTIONS.items():
    bad = []
    for ws in CASES:
        got = prefixLen(Array(ws), A[a], B[b])
        if got != expected(ws): bad.append((ws, got, expected(ws)))
    notes[mk] = "全ケース一致" if not bad else f"不一致 {len(bad)} 件。例 {bad[0]}"
    if not bad: correct.append(mk)
report(correct, notes)
