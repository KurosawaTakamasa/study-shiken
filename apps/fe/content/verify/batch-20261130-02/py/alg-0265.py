# alg-0265：boardCount の空欄 a と，boardCount({60,75,52,80,45},187) の戻り値 b
from pseudo import Array, report

def board_count(w, limit, cond):
    total = 0
    i = 1
    # and は短絡評価：左が false なら右（w[i] を使う式）は評価しない
    while i <= w.length and cond(total, w, i, limit):
        total = total + w[i]
        i = i + 1
    return i - 1

def expected(ws, limit):   # 問題文の規則どおりの素朴な計算
    t = c = 0
    for x in ws:
        if t + x > limit:
            break
        t += x; c += 1
    return c

A = {
    "total < limit":        lambda t, w, i, L: t < L,
    "total ≦ limit":        lambda t, w, i, L: t <= L,
    "total + w[i] < limit": lambda t, w, i, L: t + w[i] < L,
    "total + w[i] ≦ limit": lambda t, w, i, L: t + w[i] <= L,
}
OPTIONS = {"ア": ("total < limit", 3), "イ": ("total ≦ limit", 4),
           "ウ": ("total + w[i] < limit", 2), "エ": ("total + w[i] ≦ limit", 3)}
CASES = [([60, 75, 52, 80, 45], 187), ([60, 75, 52, 80, 45], 186), ([10], 10), ([11], 10),
         ([5, 5, 5], 15), ([5, 5, 5], 100), ([100, 1], 50)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [board_count(Array(ws), L, A[a]) for ws, L in CASES]
        exp = [expected(ws, L) for ws, L in CASES]
        ex_val = board_count(Array([60, 75, 52, 80, 45]), 187, A[a])
        ok = got == exp and ex_val == b
        notes[mark] = f"a={a}: 結果 {got}（期待 {exp}）, 例の戻り値 {ex_val}, 選択肢の b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
