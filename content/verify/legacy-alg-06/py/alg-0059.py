"""
alg-0059：移動平均
  連続する k 個の平均を1要素ずつずらして求める movingAvg の
  for の終わりの値（空欄 a）と，movingAvg({2, 4, 9, 5, 1, 6}, 3) の戻り値の2番目（b）の組合せを選ぶ。
確かめ方：
  空欄 a に各選択肢を入れて実行する。領域外の参照は Array が PseudoIndexError で止めるので，
  「領域外を参照してはならない」条件に反する選択肢はエラーで分かる。
  結果は，Python で直接計算した移動平均（要素数 n − k + 1 個）と比べる。
"""
from pseudo import Array, report


def moving_avg(data, k, a):
    result = Array()                              # 実数型の配列: result ← {}
    for i in range(1, a(data.length, k) + 1):     # for (i を 1 から a まで 1 ずつ増やす)
        s = 0                                     # s ← 0
        for j in range(0, k - 1 + 1):             # for (j を 0 から k − 1 まで 1 ずつ増やす)
            s = s + data[i + j]                   # s ← s + data[i + j]
        result.append(s / k)                      # resultの末尾 に s ÷ k を追加する（実数）
    return result                                 # return result


def expected(xs, k):
    return [sum(xs[s:s + k]) / k for s in range(len(xs) - k + 1)]


OPTIONS = {
    "ア": (lambda n, k: n, 6),
    "イ": (lambda n, k: n - k, 6),
    "ウ": (lambda n, k: n - k + 1, 5),
    "エ": (lambda n, k: n - k + 1, 6),
}
EXAMPLE = ([2, 4, 9, 5, 1, 6], 3)
CASES = [EXAMPLE, ([7], 1), ([1, 2, 3], 3), ([1, 2, 3, 4], 1), ([4, 4, 4, 4], 2), ([1, 2, 3, 4, 5], 2)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [moving_avg(Array(x), k, a).to_list() for x, k in CASES]
        want = [expected(x, k) for x, k in CASES]
        prog_ok = got == want
        second = got[0][1]
        ok = prog_ok and second == b
        notes[mark] = f"例の結果 {got[0]}，2番目 {second}（b={b}）；全ケース一致={prog_ok}；結果 {got}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー（領域外の参照）：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
