# alg-0221：ひっくり返しだけを使う整列（パンケーキソート）。空欄 a・b を当てはめて実行し、
# 小さい順に並ぶか、{4,1,3,2,5} の flip 回数が c と一致するかを確かめる。
from itertools import permutations
from pseudo import Array, report

def run(values, a, b):
    plates = Array(values)
    def flip(m):
        lo, hi = 1, m
        while lo < hi:
            plates[lo], plates[hi] = plates[hi], plates[lo]
            lo += 1; hi -= 1
    cnt = 0
    for size in range(plates.length, 1, -1):
        maxPos = 1
        for i in range(2, size + 1):
            if plates[i] > plates[maxPos]:
                maxPos = i
        if maxPos != size:
            if maxPos != 1:
                flip(a(maxPos, size, plates.length)); cnt += 1
            flip(b(maxPos, size, plates.length)); cnt += 1
    return plates.to_list(), cnt

OPTIONS = {
    "ア": (lambda mp, s, n: mp, lambda mp, s, n: n, 3),
    "イ": (lambda mp, s, n: mp, lambda mp, s, n: s, 3),
    "ウ": (lambda mp, s, n: mp, lambda mp, s, n: s, 6),
    "エ": (lambda mp, s, n: mp, lambda mp, s, n: s, 8),
    "オ": (lambda mp, s, n: s, lambda mp, s, n: mp, 3),
}
PERMS = [list(p) for k in range(1, 6) for p in permutations(range(1, k + 1))]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        res, cnt = run([4, 1, 3, 2, 5], a, b)
        sorted_all = all(run(p, a, b)[0] == sorted(p) for p in PERMS)
        ok = res == [1, 2, 3, 4, 5] and sorted_all and cnt == c
        notes[mark] = f"{{4,1,3,2,5}} → {res}、flip {cnt} 回（選択肢 c={c}）／要素数1〜5の全順列で整列={sorted_all}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
