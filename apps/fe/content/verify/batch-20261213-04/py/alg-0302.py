# alg-0302：辞書順 k 番目の並べ方を再帰で出力する printKth。
import itertools
from pseudo import Array, div, mod, report


def fact(n):
    return 1 if n <= 1 else n * fact(n - 1)


def print_kth(chars, k, fa, fb, out):
    n = chars.length
    rest = Array([])
    if n > 0:
        f = fact(n - 1)
        idx = fa(k, f)
        out.append(chars[idx])
        for i in range(1, n + 1):
            if i != idx:
                rest.append(chars[i])
        print_kth(rest, fb(k, idx, f), fa, fb, out)


A1 = lambda k, f: div(k - 1, f) + 1
A2 = lambda k, f: div(k, f) + 1
B1 = lambda k, idx, f: k - (idx - 1) * f
B2 = lambda k, idx, f: k - idx * f
B3 = lambda k, idx, f: mod(k, f)

OPTIONS = {
    "ア": (A1, B1, "CEABD"),
    "イ": (A1, B1, "CEADB"),
    "ウ": (A1, B2, "CEADB"),
    "エ": (A2, B1, "CEBAD"),
    "オ": (A2, B3, "CEBAD"),
}
letters = ["A", "B", "C", "D", "E"]
perms = ["".join(p) for p in itertools.permutations(letters)]  # 辞書順
print("正しい68番目", perms[67])
correct, notes = [], {}
for mark, (fa, fb, c) in OPTIONS.items():
    try:
        out = []
        print_kth(Array(letters), 68, fa, fb, out)
        got68 = "".join(out)
    except Exception as e:
        got68 = f"エラー（{e}）"
    allok = True
    first_bad = None
    for n in range(1, 6):
        ps = ["".join(p) for p in itertools.permutations(letters[:n])]
        for k in range(1, len(ps) + 1):
            try:
                out = []
                print_kth(Array(letters[:n]), k, fa, fb, out)
                g = "".join(out)
            except Exception as e:
                g = f"エラー（{e}）"
            if g != ps[k - 1]:
                allok = False
                first_bad = first_bad or (n, k, g, ps[k - 1])
    ok = allok and got68 == c
    notes[mark] = f"68番目の出力 {got68}（選択肢 c={c}）。n=1〜5 の全 k で正しいか：{allok}" + (f"。最初の違い {first_bad}" if first_bad else "")
    if ok:
        correct.append(mark)
report(correct, notes)
