"""
alg-0240（出現回数の少ない二つを繰り返しまとめて作る符号の木と，符号の長さの合計）のトレース表を作るプログラム。
関数 totalBits を {3, 8, 12, 5, 2, 10} に対して動かし，外側の for の1回の繰返しが終わるたびに，
r・選んだ二つの節の位置 p，q・その回数・親の回数 s・total・まとめた後の w を，トレース表の1行として出力します。
あわせて，次のことを assert で確かめます。
  - total は，木を作って求めた「出現回数 × 根からの深さ」の合計と一致する
  - 空欄 a から「q が 0 と等しい」を除くと，この入力では w[0]（範囲の外）を参照して実行時エラーになる
  - 誤りの選択肢の値が，よくある間違い（全ての文字を同じ長さの符号にする，回数の多い二つからまとめる，
    まとめた節を候補に戻さない）から来ること
  - 正解は「エ」だけ
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(a):
    # −1（候補から外した節）は，問題文のプログラムの表記に合わせて「−」（マイナス記号）で書く
    return "{" + ", ".join(("−" + str(-v)) if v < 0 else str(v) for v in a) + "}"


def total_bits(freq, need_q_zero=True, largest=False, keep_parent=True, trace=False):
    """
    need_q_zero=False … 空欄 a を「w[k] < w[q]」だけにした（q が 0 のときも w[q] を参照する）
    largest=True … 回数の最も大きい二つからまとめる
    keep_parent=False … まとめた親の節を候補に戻さない（候補がなくなったらそこで終わる）
    """
    w = Array(freq)
    n = w.length
    total = 0
    for r in range(1, n):
        p, q = 0, 0
        for k in range(1, n + 1):
            if w[k] != -1:
                better = (lambda x, y: x > y) if largest else (lambda x, y: x < y)
                if p == 0 or better(w[k], w[p]):
                    q = p
                    p = k
                elif (q == 0 or better(w[k], w[q])) if need_q_zero else better(w[k], w[q]):
                    q = k
        if q == 0:
            # 候補が一つ以下しか残っていない（親を候補に戻さないときだけ起きる）
            assert not keep_parent
            break
        wp, wq = w[p], w[q]
        s = w[p] + w[q]
        total = total + s
        w[p] = s if keep_parent else -1
        w[q] = -1
        if trace:
            emit([r, p, q, f"{wp} と {wq}", s, total, fmt(w)])
    return total


FREQ = [3, 8, 12, 5, 2, 10]
CORRECT = total_bits(FREQ, trace=True)
assert CORRECT == 95


def depth_sum(freq):
    """木を実際に作り，各文字の深さ（符号の長さ）×回数の合計を求める（total と一致することの確認）"""
    nodes = [(f, [i]) for i, f in enumerate(freq)]
    depth = [0] * len(freq)
    while len(nodes) > 1:
        nodes.sort(key=lambda t: t[0])
        (f1, l1), (f2, l2) = nodes[0], nodes[1]
        for i in l1 + l2:
            depth[i] += 1
        nodes = nodes[2:] + [(f1 + f2, l1 + l2)]
    return sum(f * d for f, d in zip(freq, depth))


assert depth_sum(FREQ) == CORRECT

# 「q が 0 と等しい」を除くと，k ＝ 2 で w[2] ＝ 8 が w[1] ＝ 3 より小さくないので elseif に進み，w[0] を参照する
try:
    total_bits(FREQ, need_q_zero=False)
    raise AssertionError("エラーにならなかった")
except PseudoIndexError:
    pass

FIXED = 3 * sum(FREQ)  # 6文字を区別するには 3 ビット必要（2ビットでは4文字まで）
assert FIXED == 120
assert total_bits(FREQ, largest=True) == 165
assert total_bits(FREQ, keep_parent=False) == 40

A_OK = "(q が 0 と等しい) or (w[k] < w[q])"
A_NG = "w[k] < w[q]"
CHOICES = {
    "ア": (A_OK, 120),
    "イ": (A_OK, 165),
    "ウ": (A_NG, 95),
    "エ": (A_OK, 95),
    "オ": (A_OK, 40),
}
ok = [k for k, (a_text, b) in CHOICES.items() if a_text == A_OK and b == CORRECT]
assert ok == ["エ"]
