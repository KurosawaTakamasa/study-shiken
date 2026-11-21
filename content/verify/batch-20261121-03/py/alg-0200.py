# alg-0200：カプレカの操作（6174）の回数。空欄 a・b を入れて countSteps を実行し，文字列で並べ替える素朴な計算と比べる
from pseudo import Array, div, mod, report


def sort_asc(d):
    vals = sorted(d.to_list())
    for i in range(1, d.length + 1):
        d[i] = vals[i - 1]


def count_steps(n, a, b, limit=50):
    d = Array([0, 0, 0, 0])
    count = 0
    while n != 6174:
        t = n
        for i in range(1, 5):
            d[i] = mod(t, 10)
            t = div(t, 10)
        sort_asc(d)
        big = 0
        small = 0
        for i in range(1, 5):
            big = big * 10 + d[a(i)]
            small = small * 10 + d[b(i)]
        n = big - small
        count += 1
        if count > limit:
            raise RuntimeError("6174 にならず繰り返しが終わらない")
    return count


def reference(n):
    c = 0
    while n != 6174:
        s = f"{n:04d}"
        big = int("".join(sorted(s, reverse=True)))
        small = int("".join(sorted(s)))
        n = big - small
        c += 1
    return c


IDX = {"d[i]": lambda i: i, "d[5 − i]": lambda i: 5 - i, "d[4 − i]": lambda i: 4 - i}
OPTIONS = {
    "ア": ("d[i]", "d[5 − i]", 3),
    "イ": ("d[4 − i]", "d[i]", 3),
    "ウ": ("d[5 − i]", "d[i]", 2),
    "エ": ("d[5 − i]", "d[i]", 3),
    "オ": ("d[5 − i]", "d[i]", 4),
}
# 問題文の例 8082 → 8532 を確かめる
assert 8820 - 288 == 8532
# 全 9000 個を5通り試すと照合スクリプトの制限時間（10秒）を超えるので，7 おきの数と境界の数で試す
EDGE = [1000, 1112, 2111, 6174, 9998, 9899, 3524, 8082]
CASES = [n for n in list(range(1000, 10000, 7)) + EDGE if len(set(str(n))) > 1]
correct, notes = [], {}
exp_c = reference(3524)
for mark, (a, b, c) in OPTIONS.items():
    try:
        got_c = count_steps(3524, IDX[a], IDX[b])
    except Exception as e:
        got_c = f"エラー {e}"
    bad = 0
    first_bad = None
    for n in CASES:
        try:
            r = count_steps(n, IDX[a], IDX[b])
        except Exception as e:
            r = f"エラー {e}"
        if r != reference(n):
            bad += 1
            first_bad = first_bad or (n, r)
    ok = bad == 0 and got_c == c == exp_c
    notes[mark] = f"countSteps(3524)={got_c}（正しくは {exp_c}），c={c}，試した数のうち合わない数 {bad} 個 例 {first_bad}"
    if ok:
        correct.append(mark)
report(correct, notes)
