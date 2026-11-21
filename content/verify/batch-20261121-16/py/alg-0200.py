# alg-0200：カプレカ操作の回数。空欄 a・b に各選択肢を入れ，1000〜9999 の全ての対象の整数で参照実装と比べ，
# countSteps(3524) が c と一致するかを調べる。
from pseudo import Array, div, mod, report

def sort_asc(d):
    vals = sorted(d.to_list())
    for i in range(1, d.length + 1):
        d[i] = vals[i - 1]

def count_steps(n, a, b):
    d = Array([0, 0, 0, 0])
    count = 0
    while n != 6174:
        if count > 20:
            raise RuntimeError("6174 にならない")
        t = n
        for i in range(1, 5):
            d[i] = mod(t, 10)
            t = div(t, 10)
        sort_asc(d)
        big = small = 0
        for i in range(1, 5):
            big = big * 10 + a(d, i)
            small = small * 10 + b(d, i)
        n = big - small
        count += 1
    return count

def reference(n):
    c = 0
    while n != 6174:
        s = sorted(f"{n:04d}")
        n = int("".join(reversed(s))) - int("".join(s))
        c += 1
    return c

assert reference(8082) >= 1
OPTIONS = {
    "ア": (lambda d, i: d[i], lambda d, i: d[5 - i], 3),
    "イ": (lambda d, i: d[4 - i], lambda d, i: d[i], 3),
    "ウ": (lambda d, i: d[5 - i], lambda d, i: d[i], 2),
    "エ": (lambda d, i: d[5 - i], lambda d, i: d[i], 3),
    "オ": (lambda d, i: d[5 - i], lambda d, i: d[i], 4),
}
TARGETS = [n for n in range(1000, 10000) if len(set(str(n))) > 1]
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    bad, err = 0, None
    for n in TARGETS:
        try:
            if count_steps(n, a, b) != reference(n):
                bad += 1
        except Exception as e:
            bad += 1; err = err or f"{n}: {e}"
    try:
        v = count_steps(3524, a, b)
    except Exception as e:
        v = f"エラー {e}"
    ok = bad == 0 and v == c
    notes[m] = f"参照と違う n の個数 {bad}（例 {err}）, countSteps(3524)={v}, c={c}"
    if ok:
        correct.append(m)
report(correct, notes)
