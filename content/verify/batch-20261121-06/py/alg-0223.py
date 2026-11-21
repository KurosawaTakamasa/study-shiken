# alg-0223：正しく対応した括弧の並びを全て作る再帰。空欄 a を入れて gen("",3,3) を実行する。
from itertools import product
from pseudo import report

def make(a):
    def run(n):
        out = []
        def gen(s, op, cl):
            if op == 0 and cl == 0:
                out.append(s); return
            if op > 0:
                gen(s + "(", op - 1, cl)
            if a(op, cl):
                gen(s + ")", op, cl - 1)
        gen("", n, n)
        return out
    return run

def valid(s):
    b = 0
    for ch in s:
        b += 1 if ch == "(" else -1
        if b < 0: return False
    return b == 0

def truth(n):
    return sorted("".join(t) for t in product("()", repeat=2 * n) if valid("".join(t)))

OPTIONS = {
    "ア": (lambda o, c: c > 0, 20, "(()))("),
    "イ": (lambda o, c: c >= o, 14, "(()))("),
    "ウ": (lambda o, c: c > o, 5, "()(())"),
    "エ": (lambda o, c: c > o, 5, "(()())"),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    f = make(a)
    out = f(3)
    fourth = out[3] if len(out) >= 4 else None
    right = all(sorted(f(n)) == truth(n) and len(set(f(n))) == len(f(n)) for n in range(0, 5))
    ok = right and len(out) == b and fourth == c
    notes[mark] = f"出力 {len(out)} 個，4番目 {fourth!r}（選択肢 b={b} c={c!r}），n=0〜4 で正しい並びだけを1回ずつ出すか：{right}，先頭の出力 {out[:6]}"
    if ok:
        correct.append(mark)
report(correct, notes)
