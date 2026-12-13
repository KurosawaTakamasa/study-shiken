# alg-0278 アナグラム判定：a・b の各組合せで isAnagram を実行し、Counter による判定と比べる
import random
from collections import Counter
from pseudo import Array, report

def code(ch): return ord(ch) - ord("a") + 1

def isAnagram(s, t, a, b):
    cnt = Array([0] * 26)
    for i in range(1, s.length + 1):
        cnt[code(s[i])] = cnt[code(s[i])] + 1
    for i in range(1, t.length + 1):
        a(cnt, t, i)
    for i in range(1, 27):
        if b(cnt, i):
            return False
    return True

def aM(cnt, t, i): cnt[code(t[i])] = cnt[code(t[i])] - 1
def aP(cnt, t, i): cnt[code(t[i])] = cnt[code(t[i])] + 1
bNE = lambda cnt, i: cnt[i] != 0
bGT = lambda cnt, i: cnt[i] > 0
bLT = lambda cnt, i: cnt[i] < 0

CASES = [("stale", "least"), ("ab", "abb"), ("abb", "ab"), ("", ""), ("a", ""), ("", "a"), ("abc", "abc"), ("abc", "abd"), ("zz", "zz")]
random.seed(2)
for _ in range(200):
    s = "".join(random.choice("abcz") for _ in range(random.randint(0, 5)))
    t = "".join(random.choice("abcz") for _ in range(random.randint(0, 5)))
    CASES.append((s, t))

OPTIONS = {"ア": (aM, bNE), "イ": (aM, bGT), "ウ": (aM, bLT), "エ": (aP, bNE), "オ": (aP, bGT), "カ": (aP, bLT)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        bad = [(s, t) for s, t in CASES if isAnagram(Array(s), Array(t), a, b) != (Counter(s) == Counter(t))]
        ok = not bad
        notes[mark] = f"例 stale/least→{isAnagram(Array('stale'), Array('least'), a, b)}、ab/abb→{isAnagram(Array('ab'), Array('abb'), a, b)}、合わない例 {bad[:3]}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
