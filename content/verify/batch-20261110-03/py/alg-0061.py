# alg-0061 clamp：各選択肢の式を lo ≦ hi のすべての組（-3〜3）で確かめる
from pseudo import report

OPTIONS = {
    "ア": lambda x, lo, hi: max(lo, min(x, hi)),
    "イ": lambda x, lo, hi: min(lo, max(x, hi)),
    "ウ": lambda x, lo, hi: max(hi, min(x, lo)),
    "エ": lambda x, lo, hi: min(max(x, lo), lo),
}
def expected(x, lo, hi):
    return lo if x < lo else hi if x > hi else x
cases = [(x, lo, hi) for x in range(-4, 5) for lo in range(-3, 4) for hi in range(lo, 4)]

correct, notes = [], {}
for mark, f in OPTIONS.items():
    bad = [(c, f(*c), expected(*c)) for c in cases if f(*c) != expected(*c)]
    ok = not bad
    notes[mark] = f"不一致 {len(bad)} 件 例：{bad[:2]}（(x,lo,hi), 結果, 正しい値）"
    if ok:
        correct.append(mark)
report(correct, notes)
