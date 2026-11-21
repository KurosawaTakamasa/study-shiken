# alg-0189：最後に交換した位置まで範囲を縮めるバブルソート。空欄 a（次の last）と b（戻り値）
from pseudo import Array, report
import itertools

def bubble(lst, nxt):
    data = Array(lst)
    last = data.length
    cnt = 0
    guard = 0
    while last > 1:
        pos = 0
        for j in range(1, last - 1 + 1):
            cnt += 1
            if data[j] > data[j + 1]:
                data[j], data[j + 1] = data[j + 1], data[j]
                pos = j
        last = nxt(pos, last)
        guard += 1
        if guard > 1000:
            raise RuntimeError("終わらない")
    return data.to_list(), cnt

def spec_cnt(lst):
    # 問題文の説明どおり：次の走査は data[1]〜data[pos] の範囲（比べるのは data[pos-1] と data[pos] まで）
    d, last, cnt = list(lst), len(lst), 0
    while last > 1:
        pos = 0
        for j in range(last - 1):
            cnt += 1
            if d[j] > d[j + 1]:
                d[j], d[j + 1] = d[j + 1], d[j]; pos = j + 1
        last = pos
    return cnt

OPTIONS = {
    "ア": (lambda p, l: p, 13), "イ": (lambda p, l: p, 16), "ウ": (lambda p, l: p, 28),
    "エ": (lambda p, l: p + 1, 13), "オ": (lambda p, l: p - 1, 13), "カ": (lambda p, l: l - 1, 13),
}
EX = [3, 5, 2, 1, 4, 7, 6, 8]
TESTS = [EX, [1], [2, 1], [1, 2, 3], [3, 2, 1], [5, 5, 1]] + [list(p) for p in itertools.permutations([1, 2, 3, 4])]

correct, notes = [], {}
for mark, (nxt, b) in OPTIONS.items():
    try:
        res = [bubble(t, nxt) for t in TESTS]
        sorted_ok = all(r[0] == sorted(t) for r, t in zip(res, TESTS))
        spec_ok = all(r[1] == spec_cnt(t) for r, t in zip(res, TESTS))
        out = bubble(EX, nxt)
        ok = sorted_ok and spec_ok and out[1] == b
        notes[mark] = f"例の戻り値 {out[1]}，整列={sorted_ok}，問題文どおりの範囲={spec_ok}，b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
