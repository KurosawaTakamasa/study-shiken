# alg-0238：二つのハッシュ関数とビットの配列による判定
from pseudo import Array, div, mod, report

def h1(x): return mod(x, 16) + 1
def h2(x): return mod(div(x, 16), 16) + 1

def setup():
    bits = Array([False] * 16)
    for x in [35, 70, 100, 201]:
        bits[h1(x)] = True; bits[h2(x)] = True
    return bits

OPTIONS = {
    "ア": (lambda b, x: b[h1(x)] and b[h2(x)], []),
    "イ": (lambda b, x: b[h1(x)] and b[h2(x)], [52, 98]),
    "ウ": (lambda b, x: b[h1(x)] or b[h2(x)], [52, 69, 98, 116, 140]),
    "エ": (lambda b, x: b[h1(x)], [52, 98, 116, 140]),
    "オ": (lambda b, x: b[h2(x)], [52, 69, 98]),
}
TESTS = [17, 52, 69, 98, 116, 140]
REG = [35, 70, 100, 201]
correct, notes = [], {}
for mark, (f, bset) in OPTIONS.items():
    bits = setup()
    got = [x for x in TESTS if f(bits, x)]
    reg_ok = all(f(bits, x) for x in REG)
    # 図の判定の方法：両方 true のときだけ true
    spec_ok = all(f(bits, x) == (bits[h1(x)] and bits[h2(x)]) for x in range(1, 600))
    ok = spec_ok and reg_ok and got == bset
    notes[mark] = f"true を返す番号 {got}（記述b={bset}），図の方法と一致={spec_ok}，登録した番号は全て true={reg_ok}"
    if ok: correct.append(mark)
report(correct, notes)
