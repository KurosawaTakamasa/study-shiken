"""
alg-0091：組合せの数を求める再帰関数 comb
  comb(5, 2) の戻り値（空欄 a）と、最初の呼出しを含めた呼出し回数（空欄 b）を求める。
確かめ方：
  擬似言語の comb をそのまま Python の再帰関数に書き直し、呼ばれるたびに数を数える。
  比較のため、境界の入力（r=0、r=n、n=0）や別の値でも、戻り値が組合せの数 nCr（math.comb）
  と一致することと、呼出し回数が 2×nCr−1 になること（葉は戻り値1の呼出しなので nCr 個）を確かめる。
  最後に、解答群の4つの (a, b) の組を、comb(5, 2) の実行結果と比べる。
"""
import math
from pseudo import report

calls = 0  # comb が呼ばれた回数（最初の呼出しも含む）


def comb(n, r):
    """○整数型: comb(整数型: n, 整数型: r)  n 個から r 個を選ぶ組合せの数を返す"""
    global calls
    calls += 1
    if r == 0 or r == n:                         # if ((r が 0 と等しい) or (r が n と等しい))
        return 1                                 #   return 1
    return comb(n - 1, r - 1) + comb(n - 1, r)   # return comb(n − 1, r − 1) + comb(n − 1, r)


def run(n, r):
    """呼出し回数を0に戻してから comb(n, r) を呼び、(戻り値, 呼出し回数) を返す"""
    global calls
    calls = 0
    v = comb(n, r)
    return v, calls


# 境界・ほかの入力での確認（プログラム自体が nCr を返すことの確認）
for n, r in [(0, 0), (1, 0), (1, 1), (4, 2), (6, 3), (5, 5), (5, 0), (5, 1)]:
    v, c = run(n, r)
    assert v == math.comb(n, r), (n, r, v)
    assert c == 2 * v - 1, (n, r, c)   # 二分木の葉の数＝戻り値、節の総数＝2×葉−1
    print(f"comb({n}, {r}) = {v}, 呼出し {c} 回")

value, count = run(5, 2)
print(f"comb(5, 2) = {value}, 呼出し {count} 回")

OPTIONS = {"ア": (10, 10), "イ": (10, 19), "ウ": (10, 20), "エ": (20, 19)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a == value) and (b == count)
    notes[mark] = f"a={a}, b={b} → 実行結果 a={value}, b={count} と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
