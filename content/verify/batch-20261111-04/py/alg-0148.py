# alg-0148：ピリオドで区切ったバージョン番号の比較
from pseudo import report

def toInt(c): return ord(c) - ord("0")

def compareVersion(v, w, a):
    i, j = 1, 1
    while a(i, j, len(v), len(w)):
        x = 0
        while i <= len(v):
            if v[i - 1] == ".": break
            x = x * 10 + toInt(v[i - 1]); i += 1
        y = 0
        while j <= len(w):
            if w[j - 1] == ".": break
            y = y * 10 + toInt(w[j - 1]); j += 1
        if x > y: return 1
        elif x < y: return -1
        i += 1; j += 1
    return 0

def ref(v, w):
    a = [int(t) for t in v.split(".")]; b = [int(t) for t in w.split(".")]
    L = max(len(a), len(b)); a += [0] * (L - len(a)); b += [0] * (L - len(b))
    return (a > b) - (a < b)

A = {"and": lambda i, j, n, m: i <= n and j <= m, "or": lambda i, j, n, m: i <= n or j <= m}
OPTIONS = {"ア": ("and", 0), "イ": ("and", -1), "ウ": ("or", -1), "エ": ("or", 0)}
TESTS = [("1.2", "1.2.0"), ("1.2", "1.2.1"), ("1.2.1", "1.2"), ("2.10.3", "2.9.9"), ("2.010", "2.10.0.1"),
         ("0", "0"), ("1", "1.0.0"), ("1.0.0.1", "1"), ("010", "10"), ("3", "12")]
correct, notes = [], {}
for m, (an, b) in OPTIONS.items():
    res = {t: compareVersion(*t, A[an]) for t in TESTS}
    bad = [t for t in TESTS if res[t] != ref(*t)]
    out = res[("2.010", "2.10.0.1")]
    ok = not bad and out == b
    notes[m] = f"a={an}：誤った入力 {bad}、compareVersion(\"2.010\", \"2.10.0.1\") = {out}、b={b}"
    if ok: correct.append(m)
report(correct, notes)
