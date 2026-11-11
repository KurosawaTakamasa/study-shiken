# alg-0153 ずらした整列済み配列の二分探索：空欄 a と b（mid の値の並び）
from pseudo import Array, div, report

def rot_search(data, target, a, trace):
    lo, hi = 1, data.length
    while lo <= hi:
        mid = div(lo + hi, 2)
        trace.append(mid)
        if data[mid] == target:
            return mid
        if data[lo] <= data[mid]:
            if data[lo] <= target < data[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:
            if a(data, lo, mid, hi, target):
                lo = mid + 1
            else:
                hi = mid - 1
    return -1

OPTIONS = {
    "ア": (lambda d, lo, m, hi, t: d[lo] <= t and t < d[m], [4, 2, 3]),
    "イ": (lambda d, lo, m, hi, t: d[m] < t and t <= d[lo], [4, 6, 7]),
    "ウ": (lambda d, lo, m, hi, t: d[m] < t and t <= d[hi], [4, 7]),
    "エ": (lambda d, lo, m, hi, t: d[m] <= t and t < d[hi], [4, 6, 7]),
    "オ": (lambda d, lo, m, hi, t: d[m] < t and t <= d[hi], [4, 6, 7]),
}
BASES = [[4, 8, 13, 17, 22, 26, 31, 35], [1], [1, 2], [1, 2, 3], [2, 5, 9, 11, 20], [3, 6, 9, 12, 15, 18, 21, 24, 27]]
arrays = [b[s:] + b[:s] for b in BASES for s in range(len(b))]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        bad = None
        for arr in arrays:
            for t in range(0, max(arr) + 2):
                exp = arr.index(t) + 1 if t in arr else -1
                if rot_search(Array(arr), t, a, []) != exp:
                    bad = (arr, t); break
            if bad: break
        tr = []
        r = rot_search(Array([26, 31, 35, 4, 8, 13, 17, 22]), 17, a, tr)
        ok = bad is None and tr == b
        notes[mark] = f"正しさ:{'OK' if bad is None else 'NG ' + str(bad)} 例の戻り値={r} mid={tr}（選択肢のb={b}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
