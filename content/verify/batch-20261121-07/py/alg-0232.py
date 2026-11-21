# alg-0232：IPv4 アドレスとネットワークの判定。a・b を入れて sameNetwork を実行し，c と比べる。
import ipaddress
from pseudo import Array, div, mod, report

A = {
    "v × 256 + part[i]": lambda v, x: v * 256 + x,
    "v + part[i]": lambda v, x: v + x,
}
B = {
    "v mod w": lambda v, w: mod(v, w),
    "(v ÷ w の商) × w": lambda v, w: div(v, w) * w,
}


def to_number(part, a):
    v = 0
    for i in range(1, 4 + 1):
        v = A[a](v, part[i])
    return v


def prefix(v, p, b):
    w = 2 ** (32 - p)
    return B[b](v, w)


def same(x, y, p, a, b):
    return prefix(to_number(x, a), p, b) == prefix(to_number(y, a), p, b)


def arr(s):
    return Array([int(t) for t in s.split(".")])


def spec(x, y, p):                       # 参照：ipaddress で同じネットワークかを判定
    return ipaddress.ip_interface(f"{x}/{p}").network == ipaddress.ip_interface(f"{y}/{p}").network


PAIRS = {"(1)": ("10.1.2.70", "10.1.2.100"), "(2)": ("10.1.2.60", "10.1.2.70"), "(3)": ("10.1.2.5", "10.1.3.5")}
EXTRA = [("192.168.1.1", "192.168.1.254", 24), ("192.168.1.1", "192.168.2.1", 24), ("1.2.3.4", "4.3.2.1", 8),
         ("10.0.0.0", "10.0.0.1", 31), ("10.0.0.1", "10.0.0.2", 31), ("255.255.255.255", "255.255.255.254", 1)]
OPTIONS = {
    "ア": ("v × 256 + part[i]", "v mod w", ["(3)"]),
    "イ": ("v + part[i]", "(v ÷ w の商) × w", ["(1)", "(2)", "(3)"]),
    "ウ": ("v × 256 + part[i]", "(v ÷ w の商) × w", ["(1)", "(2)"]),
    "エ": ("v × 256 + part[i]", "(v ÷ w の商) × w", ["(1)"]),
    "オ": ("v × 256 + part[i]", "(v ÷ w の商) × w", ["(1)", "(3)"]),
}
truth = [k for k, (x, y) in PAIRS.items() if spec(x, y, 26)]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    got = [k for k, (x, y) in PAIRS.items() if same(arr(x), arr(y), 26, a, b)]
    fits = all(same(arr(x), arr(y), p, a, b) == spec(x, y, p) for x, y, p in EXTRA) and got == truth
    ok = fits and got == c
    notes[mark] = f"a={a}，b={b}：true になる組 {got}（正しくは {truth}），追加テストでも仕様どおり {fits}，選択肢 c {c}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
