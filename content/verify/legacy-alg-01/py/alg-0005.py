"""
alg-0005：最大値の要素番号
  関数 maxIndex は要素数1以上の配列 data の最大値の要素番号を返す。最大値が複数あるときは
  最も小さい要素番号を返す。例：maxIndex({3, 7, 2, 7}) は 2。空欄 a（条件）と b（代入する値）の組合せを選ぶ。

確かめ方：
  空欄 a・b に各選択肢を入れた maxIndex を pseudo.Array で実行し，
  問題文の例と自分で考えた入力（要素数1，同じ値の並び，最大値が先頭・末尾，負の数など）で
  「最大値の最も小さい要素番号」と一致するかを比べる。
"""
from pseudo import Array, report


def max_index(data, a, b):
    # ○整数型: maxIndex(整数型の配列: data)
    idx = 1                                    # 整数型: idx ← 1
    for i in range(2, data.length + 1):        # for (i を 2 から dataの要素数 まで 1 ずつ増やす)
        if a(data, i, idx):                    #   if (空欄 a)
            idx = b(data, i, idx)              #     idx ← 空欄 b
    return idx                                 # return idx


OPTIONS = {
    "ア": (lambda d, i, idx: d[i] > d[idx], lambda d, i, idx: i),
    "イ": (lambda d, i, idx: d[i] > d[idx], lambda d, i, idx: d[i]),
    "ウ": (lambda d, i, idx: d[i] >= d[idx], lambda d, i, idx: i),
    "エ": (lambda d, i, idx: d[i] >= d[idx], lambda d, i, idx: d[i]),
    "オ": (lambda d, i, idx: d[i] > idx, lambda d, i, idx: i),
}


def expected(xs):
    """期待値：最大値が入っている要素のうち，最も小さい要素番号（1から数える）"""
    m = max(xs)
    return xs.index(m) + 1


CASES = [
    [3, 7, 2, 7],        # 問題文の例 → 2
    [5],                 # 要素数1
    [4, 4, 4],           # 同じ値の並び → 1
    [9, 1, 2],           # 最大値が先頭
    [1, 2, 9],           # 最大値が末尾
    [-5, -2, -9],        # 負の数
    [1, 100, 3, 100],    # 値が要素番号より大きい（イ・エの代入で範囲の外になる）
    [2, 3, 1],           # オ（値と番号の比較）で差が出る
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got, ok = [], True
    for xs in CASES:
        try:
            r = max_index(Array(xs), a, b)
        except Exception as e:     # 範囲の外の要素番号などは誤りの根拠
            r = f"エラー({type(e).__name__})"
        got.append(r)
        if r != expected(xs):
            ok = False
    notes[mark] = f"入力 {CASES} → 結果 {got}（期待 {[expected(x) for x in CASES]}）"
    print(mark, notes[mark])
    if ok:
        correct.append(mark)
report(correct, notes)
