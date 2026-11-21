# alg-0238：二つのハッシュ関数とビット配列
from pseudo import Array, div, mod, report

def h1(x): return mod(x, 16) + 1
def h2(x): return mod(div(x, 16), 16) + 1

def run(test):
    bits = Array([False] * 16)
    for x in [35, 70, 100, 201]:
        bits[h1(x)] = True; bits[h2(x)] = True
    reg_ok = all(test(bits, x) for x in [35, 70, 100, 201])   # 登録した番号は必ず true
    hits = [x for x in [17, 52, 69, 98, 116, 140] if test(bits, x)]
    return reg_ok, hits

OPTIONS = {
    "ア": (lambda b, x: b[h1(x)] and b[h2(x)], []),
    "イ": (lambda b, x: b[h1(x)] and b[h2(x)], [52, 98]),
    "ウ": (lambda b, x: b[h1(x)] or b[h2(x)], [52, 69, 98, 116, 140]),
    "エ": (lambda b, x: b[h1(x)], [52, 98, 116, 140]),
    "オ": (lambda b, x: b[h2(x)], [52, 69, 98]),
}
# 図の「判定」の説明：両方 true のときだけ true
SPEC = lambda b, x: b[h1(x)] and b[h2(x)]
correct, notes = [], {}
for mark, (f, bset) in OPTIONS.items():
    try:
        reg_ok, hits = run(f)
        # a が図の判定方法と一致するかを、全ての番号 1〜600 で比べる
        bits = Array([False] * 16)
        for x in [35, 70, 100, 201]:
            bits[h1(x)] = True; bits[h2(x)] = True
        same = all(bool(f(bits, x)) == bool(SPEC(bits, x)) for x in range(1, 601))
        ok = same and reg_ok and hits == bset
        notes[mark] = f"true を返す番号 {hits}（b は {bset}）、図の判定と一致 {same}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
print({x: (h1(x), h2(x)) for x in [35, 70, 100, 201, 17, 52, 69, 98, 116, 140]})
report(correct, notes)
