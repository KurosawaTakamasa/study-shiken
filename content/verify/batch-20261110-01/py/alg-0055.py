"""alg-0055：シーザー暗号。空欄 a に各式を入れた decrypt が encrypt の逆になるか、b が encrypt("ZOO",3) と一致するかを確かめる。"""
import itertools
from pseudo import Array, mod, report

def code(ch):
    return ord(ch) - ord("A")

def char(x):
    if not (0 <= x <= 25):
        raise ValueError(f"char の引数が0〜25の外：{x}")
    return chr(ord("A") + x)

def encrypt(s, k):
    S = Array(list(s)); r = ""
    for i in range(1, S.length + 1):
        r = r + char(mod(code(S[i]) + k, 26))
    return r

def decrypt(s, k, a):
    S = Array(list(s)); r = ""
    for i in range(1, S.length + 1):
        x = code(S[i])
        r = r + char(a(x, k))
    return r

b_actual = encrypt("ZOO", 3)
print('encrypt("ZOO",3) =', b_actual)

A_PLUS = lambda x, k: mod(x + k, 26)
A_MINUS = lambda x, k: mod(x - k + 26, 26)
OPTIONS = {"ア": (A_PLUS, "CRR"), "イ": (A_MINUS, "BQQ"), "ウ": (A_MINUS, "CRR"), "エ": (A_MINUS, "WLL")}
TESTS = ["ZOO", "A", "Z", "ABCXYZ", "HELLO"]
KS = [0, 1, 3, 13, 25]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        fails = [(t, k) for t, k in itertools.product(TESTS, KS) if decrypt(encrypt(t, k), k, a) != t]
        a_ok = not fails
        a_note = "decrypt が全テストで元に戻る" if a_ok else f"元に戻らない例 {fails[:3]}（例 decrypt(CRR,3)={decrypt('CRR', 3, a)}）"
    except Exception as e:
        a_ok, a_note = False, f"実行時エラー：{e}"
    b_ok = (b == b_actual)
    notes[mark] = f"a：{a_note}／b：{b} は {b_actual} と{'一致' if b_ok else '不一致'}"
    if a_ok and b_ok:
        correct.append(mark)
report(correct, notes)
