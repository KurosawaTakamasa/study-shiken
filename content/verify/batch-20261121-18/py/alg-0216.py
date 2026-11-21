# alg-0216：makeCode の空欄 a に各選択肢を入れ、符号の1の個数が偶数になるかを全 data(0〜127) で確かめる。
# b は data=1011001(2) の符号をビット反転させて hasError を実行して求める
from pseudo import div, mod, report

def countOnes(x):
    c = 0
    while x > 0:
        c = c + mod(x, 2)
        x = div(x, 2)
    return c

A = {
    "odd": lambda d: 1 - mod(countOnes(d), 2),
    "even": lambda d: mod(countOnes(d), 2),
}
def makeCode(d, a):
    return d * 2 + a(d)
def hasError(code):
    return mod(countOnes(code), 2) == 1

def flip(code, positions):           # 上位から数えて k ビット目（8ビット）を反転
    for k in positions:
        code ^= 1 << (8 - k)
    return code

data = 0b1011001
FLIPS = {"(一)": [3], "(二)": [2, 5], "(三)": [8], "(四)": [1, 8]}
OPTIONS = {
    "ア": ("odd", ["(一)", "(三)"]), "イ": ("odd", ["(二)", "(四)"]),
    "ウ": ("even", ["(一)"]), "エ": ("even", ["(一)", "(二)", "(三)", "(四)"]),
    "オ": ("even", ["(一)", "(三)"]),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    a_ok = all(countOnes(makeCode(d, A[a])) % 2 == 0 for d in range(128))
    code = makeCode(data, A[a])
    got = [k for k, f in FLIPS.items() if hasError(flip(code, f))]
    ok = a_ok and got == b
    notes[mark] = f"a：全 data で1の個数が偶数={a_ok}、符号 {code:08b}、true になる項番 {got}、選択肢の b={b}"
    if ok:
        correct.append(mark)
report(correct, notes)
