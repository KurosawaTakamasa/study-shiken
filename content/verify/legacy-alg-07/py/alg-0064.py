"""
alg-0064：正方行列の対角線（右上→左下）上の和
  antiDiagSum(m) は n 行 n 列の m の，右上から左下への対角線上の成分の和を返す。
  空欄 a（足す成分）と，m = {{1,2,0},{4,5,6},{3,8,9}} のときの戻り値 b の組合せを選ぶ。

確かめ方：
  各選択肢の a で antiDiagSum を実行し，
   (1) 問題文の例の戻り値が，その選択肢の b と一致するか
   (2) ほかの行列（1×1，2×2，4×4）でも，右上→左下の対角線の和（i 行 n−i+1 列の和を
       Array2D で別に数えた値）と一致するか
  を調べる。範囲外の番号は Array2D が PseudoIndexError にする。
"""
from pseudo import Array2D, report


def anti_diag_sum(m, a):
    n = m.rows                       # 整数型: n ← mの行数
    s = 0                            # 整数型: s ← 0
    for i in range(1, n + 1):        # for (i を 1 から n まで 1 ずつ増やす)
        s = s + a(m, n, i)           #   s ← s + {{a}}
    return s                         # return s


def truth(m):
    # 右上→左下の対角線：1行n列，2行n−1列，…，n行1列（行 r と列 c で r + c = n + 1）
    n = m.rows
    return sum(m[r, c] for r in range(1, n + 1) for c in range(1, n + 1) if r + c == n + 1)


OPTIONS = {
    "ア": (lambda m, n, i: m[i, n - i + 1], 8),
    "イ": (lambda m, n, i: m[i, n - i + 1], 15),
    "ウ": (lambda m, n, i: m[i, n - i], 8),
    "エ": (lambda m, n, i: m[n - i + 1, n - i + 1], 15),
}

EXAMPLE = [[1, 2, 0], [4, 5, 6], [3, 8, 9]]
OTHERS = [[[7]], [[1, 2], [3, 4]], [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]]]
print("例の正しい値（右上0＋中央5＋左下3）:", truth(Array2D(EXAMPLE)))

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = anti_diag_sum(Array2D(EXAMPLE), a)
        others = [(anti_diag_sum(Array2D(x), a), truth(Array2D(x))) for x in OTHERS]
        ok = got == b and got == truth(Array2D(EXAMPLE)) and all(g == t for g, t in others)
        notes[mark] = f"例の戻り値 {got}（b={b}），ほかの行列 (結果,正しい値)={others}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, ok, notes[mark])

report(correct, notes)
