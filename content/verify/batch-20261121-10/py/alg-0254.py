# alg-0254：欠けた受付番号の二分探索
from pseudo import Array, div, report

def find_missing(lst, ca, cb):
    data = Array(lst)
    s = data[1]; lo = 1; hi = data.length
    evals = 0; guard = 0
    while lo < hi:
        mid = div(lo + hi, 2)
        evals += 1
        if ca(data, s, mid):
            lo = mid + 1
        else:
            hi = cb(mid)
        guard += 1
        if guard > 100:
            raise RuntimeError("無限ループ")
    return s + lo - 1, evals

A1 = lambda d, s, mid: d[mid] == s + mid
A2 = lambda d, s, mid: d[mid] == s + mid - 1
B_MID = lambda mid: mid
B_MID1 = lambda mid: mid - 1
OPTIONS = {
    "ア": (A1, B_MID, 4, 51), "イ": (A2, B_MID, 3, 57), "ウ": (A2, B_MID1, 2, 56),
    "エ": (A2, B_MID, 3, 58), "オ": (A2, B_MID, 4, 57), "カ": (A2, B_MID1, 3, 57),
}
EX = [51, 52, 53, 54, 55, 56, 58, 59, 60]
# 全パターン：開始 s=1..3, 要素数 2..12, 欠ける位置は data[1] と data[末尾] の間
CASES = []
for s in (1, 51):
    for total in range(3, 14):          # 発行した番号の個数（欠けを含む）
        for miss in range(1, total - 1):  # 0 始まりの欠けの位置（両端は除く）
            nums = [s + t for t in range(total)]
            mv = nums.pop(miss)
            CASES.append((nums, mv))

correct, notes = [], {}
for mark, (ca, cb, c, d) in OPTIONS.items():
    try:
        allok = all(find_missing(x, ca, cb)[0] == mv for x, mv in CASES)
        r, ev = find_missing(EX, ca, cb)
        ok = allok and (ev, r) == (c, d)
        notes[mark] = f"全パターンで正しい: {allok}／例の評価回数 {ev}・戻り値 {r}／記述 c={c}, d={d}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
