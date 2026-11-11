# alg-0149 ジャンプ探索：空欄 a（while の条件）と b（比較回数）
import random
from pseudo import Array, report

def jump_search(data, target, w, cond, counter):
    n = data.length
    lo, hi = 1, min(w, n)
    while hi < n and cond(data, hi, target):
        lo = hi + 1
        hi = min(hi + w, n)
    for i in range(lo, hi + 1):
        counter[0] += 1            # for の中で data[i] と target を比較した回数
        if data[i] == target:
            return i
    return -1

def ref(lst, target):
    return lst.index(target) + 1 if target in lst else -1

OPTIONS = {
    "ア": (lambda d, h, t: d[h] <= t, 2),
    "イ": (lambda d, h, t: d[h] < t, 3),
    "ウ": (lambda d, h, t: d[h] < t, 2),
    "エ": (lambda d, h, t: d[h] > t, 3),
    "オ": (lambda d, h, t: d[h] <= t, 3),
}
EX = [2, 5, 8, 11, 14, 17, 20, 23, 26, 29]
random.seed(1)
cases = [(EX, t, w) for t in range(0, 32) for w in range(1, 12)]
cases += [([7], 7, 1), ([7], 3, 2), ([1, 2], 2, 1), ([1, 2], 2, 2)]
for _ in range(500):
    lst = sorted(random.sample(range(1, 60), random.randint(1, 12)))
    cases.append((lst, random.randint(0, 61), random.randint(1, 13)))

correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    try:
        bad = None
        for lst, t, w in cases:
            if jump_search(Array(lst), t, w, cond, [0]) != ref(lst, t):
                bad = (lst, t, w); break
        cnt = [0]
        r = jump_search(Array(EX), 23, 3, cond, cnt)
        ok = bad is None and cnt[0] == b
        notes[mark] = f"関数の正しさ:{'OK' if bad is None else 'NG 例 ' + str(bad)} 例の戻り値={r} 比較回数={cnt[0]}（選択肢のb={b}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
