# alg-0084 分散：空欄 a に各選択肢を入れて実行し、例の戻り値と b を比べる
from pseudo import Array, report

def variance(data, a):
    n = data.length
    s = sq = 0
    for i in range(1, n + 1):
        s += data[i]
        sq += data[i] * data[i]
    mean = s / n
    return sq / n - a(mean)

def truth(xs):
    m = sum(xs) / len(xs)
    return sum((x - m) ** 2 for x in xs) / len(xs)

OPTIONS = {
    "ア": (lambda m: m, 24),
    "イ": (lambda m: m * 2, 23),
    "ウ": (lambda m: m * m, 2),
    "エ": (lambda m: m * m, 4),
}
EX = [2, 4, 4, 4, 5, 5, 7, 9]
CASES = [EX, [5], [1, 2], [3, 3, 3], [1, 2, 3, 4, 10]]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = [variance(Array(x), a) for x in CASES]
    ok_a = all(abs(g - truth(x)) < 1e-9 for g, x in zip(got, CASES))
    ok = ok_a and abs(got[0] - b) < 1e-9
    notes[mark] = f"空欄a {'正しい' if ok_a else '誤り'}、例の戻り値 {got[0]}（選択肢のb {b}）、結果 {got}"
    if ok:
        correct.append(mark)
report(correct, notes)
