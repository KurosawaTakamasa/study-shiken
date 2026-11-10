"""
alg-0107 の検証：データの正規化（関数 normalize）
------------------------------------------------------------
問題の要約：
  整数型の配列 data を，最小値が0・最大値が1になるように変換した実数型の配列を返す。
  空欄 a は result の末尾に追加する式，空欄 b は normalize({20, 50, 80, 35}) の戻り値。
確かめ方：
  擬似言語を Array（要素番号は1から）で書き直し，空欄 a に各選択肢の式を入れて実行する。
  条件は (1) 例の戻り値が選択肢の b と一致する，(2) どの入力でも最小値の要素が0，最大値の要素が1になり，
  大小の順番が保たれる（正規化の定義），の両方。
"""
from pseudo import Array, report


def minOf(data):
    return min(data.to_list())


def maxOf(data):
    return max(data.to_list())


def normalize(data, expr):
    mn = minOf(data)                         # 整数型: mn ← minOf(data)
    mx = maxOf(data)                         # 整数型: mx ← maxOf(data)
    result = Array([])                       # 実数型の配列: result ← {}
    for i in range(1, data.length + 1):      # for (i を 1 から dataの要素数 まで 1 ずつ増やす)
        result.append(expr(data, i, mn, mx)) #   resultの末尾 に a を追加する（実数として計算＝ / を使う）
    return result


OPTIONS = {
    "ア": (lambda d, i, mn, mx: (d[i] - mn) / (mx - mn), [0, 0.5, 1, 0.25]),
    "イ": (lambda d, i, mn, mx: (d[i] - mn) / (mx - mn), [0, 0.5, 1, 0.35]),
    "ウ": (lambda d, i, mn, mx: (mx - d[i]) / (mx - mn), [1, 0.5, 0, 0.75]),
    "エ": (lambda d, i, mn, mx: d[i] / mx, [0.25, 0.625, 1, 0.4375]),
}
EXAMPLE = [20, 50, 80, 35]
# 境界の入力：要素数2，負の数を含む，同じ値を含む（最大と最小は異なるという前提は守る）
EXTRA = [[3, 7], [-10, 0, 10], [5, 5, 9, 1], [0, 100]]


def is_normalized(src, out):
    """最小値の要素が0，最大値の要素が1，元の大小の順番が保たれているか"""
    mn, mx = min(src), max(src)
    for s, o in zip(src, out):
        if s == mn and abs(o) > 1e-9:
            return False
        if s == mx and abs(o - 1) > 1e-9:
            return False
    return all((src[p] < src[q]) == (out[p] < out[q]) for p in range(len(src)) for q in range(len(src)))


correct, notes = [], {}
for mark, (expr, b) in OPTIONS.items():
    try:
        got = normalize(Array(EXAMPLE), expr).to_list()
        ok_b = all(abs(x - y) < 1e-9 for x, y in zip(got, b))
        ok_def = all(is_normalized(s, normalize(Array(s), expr).to_list()) for s in [EXAMPLE] + EXTRA)
        ok = ok_b and ok_def
        notes[mark] = f"例の戻り値={got}（b={b}，一致={ok_b}），最小0・最大1・順番を保つか={ok_def}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
