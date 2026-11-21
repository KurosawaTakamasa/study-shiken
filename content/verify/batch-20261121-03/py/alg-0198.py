# alg-0198：単語単位で折り返したときの行数。空欄 a を入れて countLines を実行し，素朴な折り返しと比べる
import itertools

from pseudo import Array, report


def count_lines(length, w, a):
    lines = 1
    used = 0
    for i in range(1, length.length + 1):
        if used == 0:
            used = length[i]
        elif a(used, length[i], w):
            used = used + 1 + length[i]
        else:
            lines = lines + 1
            used = length[i]
    return lines


def reference(words, w):
    """行を文字列で組み立てて，図の規則どおりに折り返した行数（期待値）"""
    rows = [""]
    for n in words:
        word = "x" * n
        if rows[-1] == "":
            rows[-1] = word
        elif len(rows[-1]) + 1 + n <= w:
            rows[-1] += " " + word
        else:
            rows.append(word)
    return len(rows)


A = {
    "used + len[i] ≦ w": lambda u, n, w: u + n <= w,
    "used + 1 + len[i] ≦ w": lambda u, n, w: u + 1 + n <= w,
    "used + 1 + len[i] < w": lambda u, n, w: u + 1 + n < w,
}
OPTIONS = {
    "ア": ("used + len[i] ≦ w", 2),
    "イ": ("used + 1 + len[i] ≦ w", 3),
    "ウ": ("used + 1 + len[i] ≦ w", 4),
    "エ": ("used + 1 + len[i] < w", 3),
    "オ": ("used + 1 + len[i] < w", 4),
}
EX = ([3, 2, 6, 5, 3, 3], 12)
# 境界の入力：要素数1，ぴったり w になる並び，w=1 など。小さい w と単語の並びを全部試す
CASES = [EX, ([5], 5), ([2, 2], 5), ([2, 2], 4), ([1, 1, 1], 1)]
for w in range(1, 6):
    for k in range(1, 5):
        for ws in itertools.product(range(1, w + 1), repeat=k):
            CASES.append((list(ws), w))

correct, notes = [], {}
exp_b = reference(*EX)
for mark, (a, b) in OPTIONS.items():
    bad = [(ws, w) for ws, w in CASES if count_lines(Array(ws), w, A[a]) != reference(ws, w)]
    got_b = count_lines(Array(EX[0]), EX[1], A[a])
    ok = not bad and got_b == b == exp_b
    notes[mark] = f"例の戻り値 {got_b}（正しくは {exp_b}），b={b}，合わない入力 {len(bad)} 件 例 {bad[:2]}"
    if ok:
        correct.append(mark)
report(correct, notes)
