# alg-0154 指数探索：出力される mid の並び（空欄は記述中の1つだけ）
import random
from pseudo import Array, div, report

def exp_search(data, target, out):
    n = data.length
    prev, bound = 0, 1
    while data[bound] < target:
        prev = bound
        bound = min(bound * 2, n)
    return bin_search(data, target, prev + 1, bound, out)

def bin_search(data, target, lo, hi, out):
    while lo <= hi:
        mid = div(lo + hi, 2)
        out.append(mid)               # mid の値を出力する
        if data[mid] == target:
            return mid
        elif data[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

DATA = [3, 7, 10, 14, 19, 23, 26, 30, 35, 41, 46, 52, 58]
OPTIONS = {"ア": [11, 9, 10], "イ": [7, 10], "ウ": [10], "エ": [11, 10], "オ": [12, 10]}

# プログラム自体が正しく動くか（境界：要素数1、先頭、最後の要素）も確かめておく
random.seed(4)
okprog = True
for _ in range(300):
    lst = sorted(random.sample(range(1, 100), random.randint(1, 15)))
    for t in range(0, lst[-1] + 1):
        exp = lst.index(t) + 1 if t in lst else -1
        if exp_search(Array(lst), t, []) != exp:
            okprog = False
out = []
r = exp_search(Array(DATA), 41, out)
correct, notes = [], {}
for mark, seq in OPTIONS.items():
    ok = seq == out
    notes[mark] = f"実行した出力 {out}（戻り値 {r}、プログラムの正しさ {okprog}）と選択肢 {seq} は{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
