# alg-0147：文字列の最小の周期と、α の比較回数
from pseudo import mod, report

def period(s, a):
    n = len(s); cnt = 0
    ch = lambda k: s[k - 1] if 1 <= k <= n else (_ for _ in ()).throw(IndexError(f"位置 {k} は範囲外"))
    for p in range(1, n + 1):
        if mod(n, p) == 0:
            ok = True; i = p + 1
            while ok and i <= n:
                cnt += 1
                if ch(i) != ch(a(i, p)):
                    ok = False
                i += 1
            if ok: return p, cnt
    return n, cnt

def ref(s):
    n = len(s)
    for p in range(1, n + 1):
        if n % p == 0 and s[:p] * (n // p) == s: return p

A = {"i − p": lambda i, p: i - p, "i − 1": lambda i, p: i - 1, "p": lambda i, p: p}
OPTIONS = {"ア": ("i − p", 9), "イ": ("i − p", 12), "ウ": ("i − p", 30), "エ": ("i − 1", 7), "オ": ("p", 7)}
TESTS = ["abab", "aaa", "abc", "a", "abaabaabaaba", "abcabcab", "aab", "abaaba", "ababab", "abcabd"]
correct, notes = [], {}
for m, (an, b) in OPTIONS.items():
    try:
        res = {s: period(s, A[an])[0] for s in TESTS}
        bad = [s for s in TESTS if res[s] != ref(s)]
        c = period("abaabaabaaba", A[an])[1]
        ok = not bad and c == b
        notes[m] = f"a={an}：誤った入力 {bad}、比較回数 {c}、b={b}"
    except Exception as e:
        ok, notes[m] = False, f"a={an}：実行時エラー {e}"
    if ok: correct.append(m)
report(correct, notes)
