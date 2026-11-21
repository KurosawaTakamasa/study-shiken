# alg-0232：IPv4 アドレスを32ビットの整数にし、先頭 p ビットを取り出して比べる
from pseudo import Array, div, mod, report


def make(a_256, b_floor):
    def toNumber(part):
        v = 0
        for i in range(1, 5):
            v = v * 256 + part[i] if a_256 else v + part[i]
        return v

    def prefix(v, p):
        w = 2 ** (32 - p)
        return div(v, w) * w if b_floor else mod(v, w)

    def sameNetwork(x, y, p):
        return prefix(toNumber(x), p) == prefix(toNumber(y), p)
    return toNumber, prefix, sameNetwork


def ip(s):
    return Array([int(x) for x in s.split(".")])


def spec_same(x, y, p):   # 説明どおり：32ビット列の先頭 p ビットを文字列で比べる
    bits = lambda s: "".join(f"{int(o):08b}" for o in s.split("."))
    return bits(x)[:p] == bits(y)[:p]


PAIRS = {"(1)": ("10.1.2.70", "10.1.2.100"), "(2)": ("10.1.2.60", "10.1.2.70"), "(3)": ("10.1.2.5", "10.1.3.5")}
EXTRA = [("192.168.0.1", "192.168.1.1", 23), ("192.168.0.1", "192.168.1.1", 24), ("1.2.3.4", "4.3.2.1", 1),
         ("255.255.255.255", "255.255.255.254", 31), ("10.0.0.1", "11.0.0.1", 8), ("10.0.0.1", "11.0.0.1", 7)]
OPTIONS = {
    "ア": (False, True, ["(1)", "(2)", "(3)"]),
    "イ": (True, False, ["(3)"]),
    "ウ": (True, True, ["(1)"]),
    "エ": (True, True, ["(1)", "(2)"]),
    "オ": (True, True, ["(1)", "(3)"]),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    toNumber, prefix, same = make(a, b)
    tn_ok = toNumber(ip("10.1.2.70")) == (10 << 24) + (1 << 16) + (2 << 8) + 70
    cases = [(x, y, 26) for x, y in PAIRS.values()] + EXTRA
    spec_ok = all(same(ip(x), ip(y), p) == spec_same(x, y, p) for x, y, p in cases)
    got = [k for k, (x, y) in PAIRS.items() if same(ip(x), ip(y), 26)]
    ok = tn_ok and spec_ok and got == c
    notes[mark] = f"toNumber正しい={tn_ok}、sameNetwork が説明どおり={spec_ok}、p=26 で true になる組 {got}（選択肢 c={c}）"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
