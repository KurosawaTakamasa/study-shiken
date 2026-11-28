"""
alg-0108：最長共通部分列（LCS，動的計画法）
  L[i, j] に x の先頭 i 文字と y の先頭 j 文字の LCS の長さを入れる。
  文字が等しいときの式（空欄 a）と，lcs("ABCBD", "BDCAB") の戻り値 b の組合せを選ぶ。

確かめ方：
  空欄 a に各選択肢の式を入れて lcs を実行し，
  (1) 総当たり（部分列を全部作る）で求めた本当の LCS の長さと，多数の入力で一致するか
  (2) 例 lcs("ABCBD", "BDCAB") の戻り値が選択肢の b と一致するか
  の両方を満たすものを正解とする。
  配列 L の番号は問題文で 0 から始まるので，pseudo.py の Array2D（1から）を
  「番号を1ずらして使う」ラッパー L0 で包み，範囲外はエラーになるようにしている。
"""
import itertools
import random

from pseudo import Array2D, report


class L0:
    """行・列の番号が 0 から始まる二次元配列（中身は Array2D。範囲チェックはそのまま効く）"""

    def __init__(self, rows, cols, fill):
        self._a = Array2D.of_size(rows, cols, fill)

    def __getitem__(self, key):
        i, j = key
        return self._a[i + 1, j + 1]

    def __setitem__(self, key, v):
        i, j = key
        self._a[i + 1, j + 1] = v


def lcs(x, y, a):
    """a(L, i, j) が空欄 a の式"""
    m = len(x)                                       # 整数型: m ← xの文字数
    n = len(y)                                       # 整数型: n ← yの文字数
    L = L0(m + 1, n + 1, 0)                          # L ← {(m + 1)行(n + 1)列の 0}
    for i in range(1, m + 1):                        # for (i を 1 から m まで 1 ずつ増やす)
        for j in range(1, n + 1):                    #   for (j を 1 から n まで 1 ずつ増やす)
            if x[i - 1] == y[j - 1]:                 #     if (x の i 文字目 が y の j 文字目 と等しい)  ※Python の文字列は0から
                L[i, j] = a(L, i, j)                 #       L[i, j] ← a
            else:
                L[i, j] = max(L[i - 1, j], L[i, j - 1])  # L[i, j] ← max(L[i − 1, j], L[i, j − 1])
    return L[m, n]                                   # return L[m, n]


def brute(x, y):
    """総当たり：x の部分列を長い順に作り，y の部分列にもなるものの最大の長さ"""
    def is_sub(s, t):
        it = iter(t)
        return all(c in it for c in s)
    for k in range(len(x), -1, -1):
        for idx in itertools.combinations(range(len(x)), k):
            if is_sub("".join(x[p] for p in idx), y):
                return k
    return 0


OPTIONS = {
    "ア": (lambda L, i, j: L[i - 1, j - 1] + 1, 2),
    "イ": (lambda L, i, j: L[i - 1, j - 1] + 1, 3),
    "ウ": (lambda L, i, j: L[i - 1, j] + 1, 4),
    "エ": (lambda L, i, j: max(L[i - 1, j], L[i, j - 1]) + 1, 3),
}
random.seed(1)
CASES = [("ABCBD", "BDCAB"), ("A", "A"), ("A", "B"), ("", "ABC"), ("AAAA", "AA"), ("AA", "AAAA"),
         ("ABC", "ABC"), ("ABAB", "BABA")]
CASES += [("".join(random.choice("ABC") for _ in range(random.randint(0, 7))),
           "".join(random.choice("ABC") for _ in range(random.randint(0, 7)))) for _ in range(300)]
print("例の本当の LCS の長さ:", brute("ABCBD", "BDCAB"))

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        bad = [(x, y, lcs(x, y, a), brute(x, y)) for x, y in CASES if lcs(x, y, a) != brute(x, y)]
        got = lcs("ABCBD", "BDCAB", a)
        b_ok = got == b
        notes[mark] = (f"例の戻り値 {got}（選択肢 b {b}：{'一致' if b_ok else '不一致'}）、"
                       f"{len(CASES)}件中 総当たりと違う件数 {len(bad)}" + (f"（例 {bad[0]}）" if bad else ""))
        if not bad and b_ok:
            correct.append(mark)
    except Exception as e:
        notes[mark] = f"実行時エラー：{e}"
report(correct, notes)
