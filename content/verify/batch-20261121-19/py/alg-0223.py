# alg-0223：正しく対応した括弧の並びを全て作る再帰。空欄 a を当てはめて gen("",3,3) を実行し、
# 出力が「正しく対応した並びを全て1回ずつ」になるか、個数 b と4番目 c が一致するかを確かめる。
from itertools import product
from pseudo import report

def gen_all(n, cond_a):
    out = []
    def gen(s, open_, close):
        if open_ == 0 and close == 0:
            out.append(s); return
        if open_ > 0:
            gen(s + "(", open_ - 1, close)
        if cond_a(open_, close):
            gen(s + ")", open_, close - 1)
    gen("", n, n)
    return out

def valid_all(n):
    res = set()
    for t in product("()", repeat=2 * n):
        s = "".join(t); bal = 0; good = True
        for ch in s:
            bal += 1 if ch == "(" else -1
            if bal < 0: good = False; break
        if good and bal == 0: res.add(s)
    return res

OPTIONS = {
    "ア": (lambda o, c: c > 0, 20, "(()))("),
    "イ": (lambda o, c: c >= o, 14, "(()))("),
    "ウ": (lambda o, c: c > o, 5, "()(())"),
    "エ": (lambda o, c: c > o, 5, "(()())"),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        out3 = gen_all(3, a)
        all_ok = all(sorted(gen_all(n, a)) == sorted(valid_all(n)) for n in range(0, 6))
        fourth = out3[3] if len(out3) >= 4 else None
        ok = all_ok and len(out3) == b and fourth == c
        notes[mark] = f"gen(\"\",3,3) の出力 {len(out3)} 個 {out3[:6]}…、4番目 {fourth}（選択肢 b={b} c={c}）／n=0〜5 で正しい並びと一致={all_ok}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
