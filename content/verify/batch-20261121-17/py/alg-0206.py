# alg-0206：空欄 a の各式で shift を作り、search を実行して外側の while の開始時の pos の列を記録する
from pseudo import Array, report

def code(c):
    return ord(c) - ord("a") + 1

def ch(s, k):          # 文字列の k 文字目（1から）。範囲の外はエラー
    if k < 1 or k > len(s):
        raise IndexError(f"文字の位置 {k} は範囲の外")
    return s[k - 1]

def search(text, pat, a):
    n = len(text); m = len(pat)
    shift = Array([m] * 26)
    for i in range(1, m):
        shift[code(ch(pat, i))] = a(m, i)
    trace = []
    pos = 1
    while pos <= n - m + 1:
        trace.append(pos)
        if len(trace) > 1000:
            raise RuntimeError("終わらない")
        j = m
        while j >= 1:
            if ch(text, pos + j - 1) != ch(pat, j):
                break
            j -= 1
        if j == 0:
            return pos, trace, shift
        c = ch(text, pos + m - 1)
        pos = pos + shift[code(c)]
    return 0, trace, shift

def naive(text, pat):
    k = text.find(pat)
    return k + 1 if k >= 0 else 0

A = {"m − i": lambda m, i: m - i, "i": lambda m, i: i, "m − i − 1": lambda m, i: m - i - 1}
OPTIONS = {
    "ア": ("m − i", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
    "イ": ("m − i", [1, 3, 5, 11]),
    "ウ": ("m − i", [1, 7]),
    "エ": ("i", [1, 3, 5, 11]),
    "オ": ("m − i − 1", [1, 2, 6, 10]),
}
import itertools
TESTS = [("sakurasakusakana", "sakana"), ("aaaa", "a"), ("abcab", "ab"), ("abc", "abc"), ("abab", "bab")]
for L in range(1, 6):
    for t in itertools.product("ab", repeat=L):
        for pl in range(1, L + 1):
            for p in itertools.product("ab", repeat=pl):
                TESTS.append(("".join(t), "".join(p)))

correct, notes = [], {}
for mark, (an, bval) in OPTIONS.items():
    a = A[an]
    try:
        r, trace, shift = search("sakurasakusakana", "sakana", a)
        ex = {c: shift[code(c)] for c in "knz"}
        bad = None
        for t, p in TESTS:
            got = search(t, p, a)[0]
            if got != naive(t, p):
                bad = (t, p, got); break
        ok = bad is None and trace == bval and ex == {"k": 3, "n": 1, "z": 6}
        notes[mark] = (f"a={an}: 戻り値 {r}、pos の列 {trace}（b の選択肢 {bval}）、sakana のずらし幅 k,n,z={ex}、"
                       f"全探索で最初の位置と一致={bad is None}" + (f"（反例 {bad}）" if bad else ""))
    except Exception as e:
        ok = False; notes[mark] = f"a={an}: 実行時エラー {e!r}"
    if ok: correct.append(mark)
report(correct, notes)
