# alg-0082 番兵：空欄に各選択肢を入れて実行する（見つかる・見つからない・末尾で見つかる・要素数0）
from pseudo import Array, report

def find(data, x, cond):
    n = data.length
    i = 1
    data.append(x)
    while data[i] != x:
        i += 1
    if cond(i, n):
        return 0
    return i

OPTIONS = {
    "ア": lambda i, n: i > n,
    "イ": lambda i, n: i == n,
    "ウ": lambda i, n: i >= n,
    "エ": lambda i, n: i < n,
}
CASES = [([3, 5, 7], 5, 2), ([3, 5, 7], 7, 3), ([3, 5, 7], 3, 1), ([3, 5, 7], 9, 0), ([], 1, 0), ([4], 4, 1), ([2, 2], 2, 1)]
correct, notes = [], {}
for mark, cond in OPTIONS.items():
    try:
        got = []
        for xs, x, _ in CASES:
            d = Array(xs)
            got.append(find(d, x, cond))
        ok = got == [e for _, _, e in CASES]
        notes[mark] = f"結果 {got}（正しくは {[e for _, _, e in CASES]}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
