# alg-0254：欠けた受付番号を二分探索で求める
from pseudo import Array, div, report

def find_missing(data, a, b, cnt):
    s = data[1]
    lo, hi = 1, data.length
    guard = 0
    while lo < hi:
        mid = div(lo + hi, 2)
        cnt[0] += 1
        if a(data, mid, s):
            lo = mid + 1
        else:
            hi = b(mid)
        guard += 1
        if guard > 100:
            raise RuntimeError("無限ループ")
    return s + lo - 1

A1 = lambda d, mid, s: d[mid] == s + mid
A2 = lambda d, mid, s: d[mid] == s + mid - 1
OPTIONS = {
    "ア": (A1, lambda m: m, 4, 51),
    "イ": (A2, lambda m: m, 3, 57),
    "ウ": (A2, lambda m: m - 1, 2, 56),
    "エ": (A2, lambda m: m, 3, 58),
    "オ": (A2, lambda m: m, 4, 57),
    "カ": (A2, lambda m: m - 1, 3, 57),
}
EX = [51, 52, 53, 54, 55, 56, 58, 59, 60]
CASES = []
for n in range(2, 12):            # 要素数 n、欠けは2番目〜n番目の前（間にある）
    for miss in range(1, n):      # 0始まり：s+miss が欠ける
        full = list(range(100, 100 + n + 1))
        CASES.append((full[:miss] + full[miss + 1:], 100 + miss))

correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    try:
        cnt = [0]
        got = find_missing(Array(EX), a, b, cnt)
        fails = []
        for data, ans in CASES:
            try:
                r = find_missing(Array(data), a, b, [0])
            except Exception as e:
                r = f"エラー {e}"
            if r != ans:
                fails.append((data, ans, r))
        ok = not fails and cnt[0] == c and got == d
        notes[mark] = f"例：評価 {cnt[0]} 回・戻り値 {got}（記述 c={c}, d={d}）、他の入力での不一致 {len(fails)} 件 {fails[:1]}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
