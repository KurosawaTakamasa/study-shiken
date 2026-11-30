# alg-0269：補間探索。空欄 a・b と，★の行の実行回数 c・d
import itertools, random
from pseudo import Array, div, report

def search(data, target, a, b):
    lo = 1; hi = data.length
    star = 0
    while b(data, lo, hi, target):   # and は短絡評価として扱う（lo≦hi が偽なら data[lo] を読まない）
        if star > 1000:
            raise RuntimeError("繰返しが終わらない（無限ループ）")
        if data[lo] == target:
            return lo, star
        pos = a(data, lo, hi, target); star += 1   # ★
        if data[pos] == target:
            return pos, star
        elif data[pos] < target:
            lo = pos + 1
        else:
            hi = pos - 1
    return -1, star

A_BIN = lambda d, lo, hi, t: lo + div(hi - lo, 2)
A_INT = lambda d, lo, hi, t: lo + div((t - d[lo]) * (hi - lo), d[hi] - d[lo])
B_SIMPLE = lambda d, lo, hi, t: lo <= hi
B_FULL = lambda d, lo, hi, t: (lo <= hi) and (d[lo] <= t) and (t <= d[hi])

OPTIONS = {
    "ア": (A_BIN, B_FULL, 1, 2),
    "イ": (A_INT, B_SIMPLE, 4, 4),
    "ウ": (A_INT, B_FULL, 4, 2),
    "エ": (A_INT, B_FULL, 4, 3),
    "オ": (A_INT, B_FULL, 5, 4),
}
D = [1, 2, 4, 8, 16, 32, 64, 128]

# 問題文の例：lo=1,hi=9,data[1]=10,data[9]=50,target=20 → pos=3
ex = Array([10, 15, 20, 25, 30, 35, 40, 45, 50])

random.seed(1)
CASES = []
for _ in range(300):
    n = random.randint(1, 10)
    arr = sorted(random.sample(range(-30, 60), n))
    for t in range(-35, 65, 3):
        CASES.append((arr, t))
CASES += [(D, t) for t in range(-2, 135)]

correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    try:
        r16 = search(Array(D), 16, a, b)
        r50 = search(Array(D), 50, a, b)
        pos_ex = a(ex, 1, 9, 20)
        bad = 0; err = None
        for arr, t in CASES:
            try:
                got, _ = search(Array(arr), t, a, b)
            except Exception as e:
                err = err or f"{arr},{t}: {e}"; bad += 1; continue
            exp = arr.index(t) + 1 if t in arr else -1
            if got != exp:
                bad += 1
        ok = bad == 0 and pos_ex == 3 and r16 == (5, c) and r50 == (-1, d)
        notes[mark] = (f"例のpos={pos_ex}, search(16)→{r16}, search(50)→{r50}, 選択肢 c={c},d={d}, "
                       f"ランダム等{len(CASES)}件で誤り/エラー {bad}件" + (f"（エラー例 {err}）" if err else ""))
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
