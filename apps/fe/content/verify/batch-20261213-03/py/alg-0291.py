# alg-0291：通し番号から座席コード
from pseudo import div, mod, report

def expected(k, w):
    # 定義どおりに1席ずつ数える
    row, num = 1, 0
    for _ in range(k):
        num += 1
        if num > w:
            row, num = row + 1, 1
    return row * 100 + num

A = {"k÷w+1": lambda k, w: div(k, w) + 1, "(k+w-1)÷w": lambda k, w: div(k + w - 1, w)}
B = {"k mod w": lambda k, w: mod(k, w), "(k-1)mod w+1": lambda k, w: mod(k - 1, w) + 1,
     "(k+w-1)mod w": lambda k, w: mod(k + w - 1, w)}
OPTIONS = {"ア": ("k÷w+1", "k mod w"), "イ": ("k÷w+1", "(k-1)mod w+1"),
           "ウ": ("(k+w-1)÷w", "k mod w"), "エ": ("(k+w-1)÷w", "(k-1)mod w+1"),
           "オ": ("(k+w-1)÷w", "(k+w-1)mod w")}
CASES = [(k, w) for w in range(2, 100) for k in range(1, 3 * w + 2)]
assert expected(6, 6) == 106 and expected(7, 6) == 201
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    bad = [(k, w, A[a](k, w) * 100 + B[b](k, w), expected(k, w)) for k, w in CASES
           if A[a](k, w) * 100 + B[b](k, w) != expected(k, w)]
    notes[m] = "全ケース一致" if not bad else f"不一致 {len(bad)} 件。例 (k,w,結果,期待)={bad[0]}"
    if not bad: correct.append(m)
report(correct, notes)
