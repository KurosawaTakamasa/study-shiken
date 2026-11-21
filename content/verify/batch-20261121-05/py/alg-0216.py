# alg-0216：makeCode の空欄 a に各選択肢を入れ、(1) 全ての data で符号の1の個数が偶数になるか、
# (2) 表の(一)〜(四)の反転で hasError が true になるものが b と一致するか、を確かめる。
from pseudo import Array, div, mod, report


def countOnes(x):
    c = 0
    while x > 0:
        c = c + mod(x, 2)
        x = div(x, 2)
    return c


def hasError(code):
    return mod(countOnes(code), 2) == 1


A_EVEN = lambda data: mod(countOnes(data), 2)
A_ODD = lambda data: 1 - mod(countOnes(data), 2)

FLIPS = Array([[3], [2, 5], [8], [1, 8]])  # (一)〜(四)：上位から数えたビットの位置
NAMES = Array(["(一)", "(二)", "(三)", "(四)"])


def flip(code, positions):
    for pos in positions:
        code ^= 1 << (8 - pos)  # 上位から pos ビット目 ＝ 下位から 8−pos ビット目
    return code


OPTIONS = {
    "ア": (A_EVEN, ["(一)", "(二)", "(三)", "(四)"]),
    "イ": (A_ODD, ["(二)", "(四)"]),
    "ウ": (A_EVEN, ["(一)"]),
    "エ": (A_EVEN, ["(一)", "(三)"]),
    "オ": (A_ODD, ["(一)", "(三)"]),
}
data = int("1011001", 2)
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    even_ok = all(mod(countOnes(d * 2 + a(d)), 2) == 0 for d in range(0, 128))
    code = data * 2 + a(data)
    got = [NAMES[k] for k in range(1, 5) if hasError(flip(code, FLIPS[k]))]
    ok = even_ok and got == b
    notes[mark] = (f"符号 {code:08b}、true になる項番 {got}／選択肢 b {b}、"
                   + ("全 data で1の個数が偶数" if even_ok else "1の個数が奇数になる（方針に反する）"))
    if ok:
        correct.append(mark)
report(correct, notes)
