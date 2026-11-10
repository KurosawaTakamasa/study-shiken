"""
alg-0074：画像の90度回転（受験者の立場で解いた検証）

■ 問題の要約
  rotate(m) は n 行 n 列の二次元配列 m を時計回りに90度回転した配列 r を返す。
  二重の for で全部の (i, j) について「空欄 ← m[i, j]」を実行する。空欄に入る r の位置を選ぶ。
■ 確かめ方
  空欄に各選択肢の位置を入れて実行し、問題の図の例（3行3列）と、
  1行1列・2行2列・4行4列で、「時計回り90度」の正しい結果（正解は独立に作る：
  回転後の i 行 j 列目 = 回転前の (n − j + 1) 行 i 列目）と比べる。
"""
from pseudo import Array2D, report


def rotate(m, pos):                     # ○整数型の二次元配列: rotate(整数型の二次元配列: m)
    n = m.rows                          #   整数型: n ← mの行数
    r = Array2D.of_size(n, n, 0)        #   整数型の二次元配列: r ← {n行n列の 0}
    for i in range(1, n + 1):           #   for (i を 1 から n まで 1 ずつ増やす)
        for j in range(1, n + 1):       #     for (j を 1 から n まで 1 ずつ増やす)
            r[pos(n, i, j)] = m[i, j]   #       {{}} ← m[i, j]
    return r                            #   return r


def expected(rows):
    """時計回り90度の答えを、rotate とは別の作り方で作る（回転後の1行目 = 回転前の1列目を下から読んだもの）"""
    n = len(rows)
    return [[rows[n - 1 - k][c] for k in range(n)] for c in range(n)]


OPTIONS = {
    "ア": lambda n, i, j: (n - i + 1, n - j + 1),
    "イ": lambda n, i, j: (j, n - i + 1),
    "ウ": lambda n, i, j: (n - j + 1, i),
    "エ": lambda n, i, j: (j, i),
}
CASES = [
    [[1, 2, 3], [4, 5, 6], [7, 8, 9]],                       # 問題の図の例 → {{7,4,1},{8,5,2},{9,6,3}}
    [[5]],                                                   # 1行1列
    [[1, 2], [3, 4]],                                        # 2行2列（偶数）
    [[i * 4 + j for j in range(1, 5)] for i in range(4)],    # 4行4列
]
assert expected(CASES[0]) == [[7, 4, 1], [8, 5, 2], [9, 6, 3]]  # 期待値の作り方が図と合うことを先に確認

correct, notes = [], {}
for mark, pos in OPTIONS.items():
    try:
        got = [rotate(Array2D(c), pos).to_lists() for c in CASES]
        ok = got == [expected(c) for c in CASES]
        notes[mark] = f"3行3列の結果 {got[0]}、2行2列 {got[2]}" + ("（全部一致）" if ok else "（期待と不一致）")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
