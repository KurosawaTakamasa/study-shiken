# alg-0221：flip だけを使う整列（パンケーキソート）。空欄 a・b を入れて実行し，整列できるかと戻り値を調べる。
from itertools import permutations
from pseudo import Array, report

def make(a, b):
    def run(values):
        plates = Array(values)
        def flip(m):
            lo, hi = 1, m
            while lo < hi:
                tmp = plates[lo]; plates[lo] = plates[hi]; plates[hi] = tmp
                lo += 1; hi -= 1
        cnt = 0
        for size in range(plates.length, 1, -1):
            maxPos = 1
            for i in range(2, size + 1):
                if plates[i] > plates[maxPos]:
                    maxPos = i
            if maxPos != size:
                if maxPos != 1:
                    flip(a(maxPos, size, plates)); cnt += 1
                flip(b(maxPos, size, plates)); cnt += 1
        return cnt, plates.to_list()
    return run

OPTIONS = {
    "ア": (lambda mp, s, pl: mp, lambda mp, s, pl: s, 3),
    "イ": (lambda mp, s, pl: mp, lambda mp, s, pl: s, 8),
    "ウ": (lambda mp, s, pl: mp, lambda mp, s, pl: pl.length, 3),
    "エ": (lambda mp, s, pl: s, lambda mp, s, pl: mp, 3),
    "オ": (lambda mp, s, pl: mp, lambda mp, s, pl: s, 6),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        f = make(a, b)
        cnt, res = f([4, 1, 3, 2, 5])
        # 全ての並び（要素数1〜5）で整列できるか
        sorts_all = all(f(list(pm))[1] == sorted(pm) for n in range(1, 6) for pm in permutations(range(1, n + 1)))
        ok = sorts_all and cnt == c
        notes[mark] = f"{{4,1,3,2,5}} の戻り値 {cnt}，結果 {res}（選択肢 c={c}），全ての並びで整列できるか：{sorts_all}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
