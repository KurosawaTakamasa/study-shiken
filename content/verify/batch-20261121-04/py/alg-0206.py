# alg-0206：末尾の文字で決まる幅だけずらす文字列探索（Horspool 法）。
from pseudo import Array, report

def code(c):
    return ord(c) - ord("a") + 1

def ch(s, k):  # 1から数える文字の位置
    if not (1 <= k <= len(s)):
        raise IndexError(f"文字の位置 {k} が範囲外")
    return s[k - 1]

def search(text, pat, a, log):
    n = len(text); m = len(pat)
    shift = Array([m] * 26)
    for i in range(1, m):
        shift[code(ch(pat, i))] = a(m, i)
    pos = 1
    guard = 0
    while pos <= n - m + 1:
        guard += 1
        if guard > 1000:
            raise RuntimeError("終わらない")
        log.append(pos)
        j = m
        while j >= 1:
            if ch(text, pos + j - 1) != ch(pat, j):
                break
            j -= 1
        if j == 0:
            return pos, shift
        c = ch(text, pos + m - 1)
        pos = pos + shift[code(c)]
    return 0, shift

A = {"m-i": lambda m, i: m - i, "i": lambda m, i: i, "m-i-1": lambda m, i: m - i - 1}
OPTIONS = {"ア": ("m-i", [1,2,3,4,5,6,7,8,9,10,11]), "イ": ("m-i", [1,3,5,11]), "ウ": ("m-i", [1,7]),
           "エ": ("i", [1,3,5,11]), "オ": ("m-i-1", [1,2,6,10])}
EXTRA = [("abcabd", "abd"), ("aaaa", "aa"), ("xyz", "xyz"), ("banana", "nan"), ("abcdefg", "zz"), ("sakana", "sakana")]

def naive(t, p):
    k = t.find(p)
    return k + 1
correct, notes = [], {}
for mk, (an, b) in OPTIONS.items():
    try:
        log = []
        r, shift = search("sakurasakusakana", "sakana", A[an], log)
        sk, sn, sz = shift[code("k")], shift[code("n")], shift[code("z")]
        ext = [search(t, p, A[an], [])[0] == naive(t, p) for t, p in EXTRA]
        ok = log == b and (sk, sn, sz) == (3, 1, 6) and all(ext) and r == naive("sakurasakusakana", "sakana")
        notes[mk] = f"a={an} pos の記録={log} 戻り値={r} 記述b={b} ずらし幅 k,n,z={sk},{sn},{sz} 追加の入力={ext}"
    except Exception as e:
        ok, notes[mk] = False, f"a={an} 実行時エラー：{e}"
    if ok:
        correct.append(mk)
report(correct, notes)
