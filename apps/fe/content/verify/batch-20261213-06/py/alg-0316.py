# alg-0316：昇順の検査と「二つを1回入れ替えれば昇順にできるか」の判定
# 空欄 a・b に各選択肢の式を入れて canFix を実行し、
#  (1) 全探索（すべての2要素の入れ替えを試す）の正解と、多くの配列で一致するか
#  (2) 問題文の4つの配列で true になる数が、選択肢の c と一致するか
# の両方を満たすものを正解とする。
import itertools
import random
from pseudo import Array, report


def is_sorted(data):
    for k in range(1, data.length - 1 + 1):
        if data[k] > data[k + 1]:
            return False
    return True


def can_fix(data, a, b):
    n = data.length
    i = 1
    j = n
    while i < n:
        if a(data, i):
            break
        i += 1
    if i == n:
        return True
    guard = 0
    while b(data, j):
        j -= 1
        guard += 1
        if guard > 1000:
            raise RuntimeError("繰返しが終わらない")
    data[i], data[j] = data[j], data[i]
    return is_sorted(data)


def brute(lst):
    if lst == sorted(lst):
        return True
    for p, q in itertools.combinations(range(len(lst)), 2):
        t = lst[:]
        t[p], t[q] = t[q], t[p]
        if t == sorted(t):
            return True
    return False


A_GT = lambda d, i: d[i] > d[i + 1]
A_LT = lambda d, i: d[i] < d[i + 1]
B_LT = lambda d, j: d[j - 1] < d[j]
B_GT = lambda d, j: d[j - 1] > d[j]

OPTIONS = {
    "ア": (A_GT, B_LT, 2),
    "イ": (A_GT, B_LT, 3),
    "ウ": (A_GT, B_GT, 2),
    "エ": (A_LT, B_LT, 2),
    "オ": (A_LT, B_GT, 3),
}
CASES = [[1, 6, 3, 4, 5, 2, 7], [1, 5, 3, 4, 2, 6, 8, 7], [3, 1, 2, 4], [1, 2, 4, 3]]

# 全探索用のテスト入力：要素数2〜6のすべての並べ替え＋ランダム
tests = []
for n in range(2, 7):
    tests += [list(p) for p in itertools.permutations(range(1, n + 1))]
rnd = random.Random(0)
for _ in range(500):
    n = rnd.randint(2, 10)
    tests.append(rnd.sample(range(1, 100), n))

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        mism = None
        for t in tests:
            try:
                got = can_fix(Array(t), a, b)
            except Exception as e:
                got = f"エラー({e})"
            if got != brute(t):
                mism = f"{t} で {got}（正しくは {brute(t)}）"
                break
        per = [can_fix(Array(t), a, b) for t in CASES]
        cnt = sum(1 for v in per if v is True)
        ok = mism is None and cnt == c
        notes[mark] = f"全探索との比較：{'すべて一致' if mism is None else '不一致 ' + mism}／問題文の4配列の結果 {per}，true の数 {cnt}，選択肢の c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
print("全探索での4配列：", [brute(t) for t in CASES])
report(correct, notes)
