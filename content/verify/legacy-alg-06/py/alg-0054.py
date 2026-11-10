"""
alg-0054：行列の積（空欄 a の式と，記述の b の値の組合せ）

■ 問題の要約
  multiply(A, B) は n×p の A と p×m の B の積 C（n×m）を返す。
  s ← s + A[i, k] × {{a}} の a と，A={{1,2},{3,4}}, B={{5,6},{7,8}} のときの C[2,1]（b）を選ぶ。
■ 確かめ方
  Array2D（要素番号1から）で multiply を書き直し，a に B[j, k] / B[k, j] を入れて実行する。
  正方行列だけだと B[j,k]（転置）でも動いてしまうので，正方でない行列（2×3 と 3×2，1×3 と 3×1 など）
  でも Python で別に計算した正しい積と比べる。b は a が正しいときの C[2,1] と比べる。
"""
from pseudo import Array2D, report


def multiply(A, B, a):
    n = A.rows                                   # n ← Aの行数
    p = A.cols                                   # p ← Aの列数
    m = B.cols                                   # m ← Bの列数
    C = Array2D.of_size(n, m, 0)                 # C ← {n行m列の 0}
    for i in range(1, n + 1):                    # for (i を 1 から n まで)
        for j in range(1, m + 1):                #   for (j を 1 から m まで)
            s = 0                                #     s ← 0
            for k in range(1, p + 1):            #     for (k を 1 から p まで)
                s = s + A[i, k] * a(B, j, k)     #       s ← s + A[i, k] × {{a}}
            C[i, j] = s                          #     C[i, j] ← s
    return C                                     # return C


def ref(A, B):
    """比較用の正しい積（ふつうの Python で計算）"""
    return [[sum(A[i][k] * B[k][j] for k in range(len(B))) for j in range(len(B[0]))] for i in range(len(A))]


A_EX, B_EX = [[1, 2], [3, 4]], [[5, 6], [7, 8]]
CASES = [
    (A_EX, B_EX),
    ([[1, 2, 3], [4, 5, 6]], [[7, 8], [9, 10], [11, 12]]),   # 2×3 と 3×2
    ([[1, 2, 3]], [[4], [5], [6]]),                            # 1×3 と 3×1
    ([[1, 2], [3, 4], [5, 6]], [[1, 0, 2], [0, 1, 3]]),        # 3×2 と 2×3
    ([[2]], [[3]]),                                            # 1×1
]

A_OPT = {"B[j, k]": lambda B, j, k: B[j, k], "B[k, j]": lambda B, j, k: B[k, j]}
OPTIONS = {"ア": ("B[j, k]", 39), "イ": ("B[j, k]", 43), "ウ": ("B[k, j]", 39), "エ": ("B[k, j]", 43)}

correct, notes = [], {}
for mark, (aname, bval) in OPTIONS.items():
    log, ok = [], True
    for A, B in CASES:
        try:
            got = multiply(Array2D(A), Array2D(B), A_OPT[aname]).to_lists()
            good = got == ref(A, B)
            log.append(f"{len(A)}x{len(A[0])}・{len(B)}x{len(B[0])}→{got}{'' if good else '×(正しくは'+str(ref(A,B))+')'}")
        except Exception as ex:
            good = False
            log.append(f"{len(A)}x{len(A[0])}・{len(B)}x{len(B[0])}→エラー {ex}")
        ok = ok and good
    # b：a が正しい式のときの C[2, 1]
    c21 = multiply(Array2D(A_EX), Array2D(B_EX), A_OPT["B[k, j]"])[2, 1]
    ok_b = (c21 == bval)
    log.append(f"b={bval}（実際の C[2,1]={c21}）{'' if ok_b else '×'}")
    notes[mark] = "；".join(log)
    if ok and ok_b:
        correct.append(mark)
    print(mark, ok, ok_b, notes[mark])

report(correct, notes)
