"""
alg-0087：チェックディジット checkDigit（プログラムの空欄 a と記述中の空欄 b）
  ① 奇数桁の和 + 偶数桁の和×3 を s とする。② s + CD が10の倍数になる 0〜9 の CD を返す。
確かめ方：
  各選択肢の式 a でプログラムを実行し、
  (1) 問題文の入力 {4,9,0,1,2,3,4,5,6,7,8,9} の戻り値が、選択肢の b と一致するか
  (2) いろいろな入力（s が10の倍数になる入力を含む）で、戻り値が 0〜9 で s+戻り値 が10の倍数になるか
  を確かめる。s mod 10 が 0 のときに 10 を返す式は、0〜9 の条件を満たさない。
"""
import itertools
from pseudo import Array, mod, report


def check_digit(d, a):
    s = 0                               # 整数型: s ← 0
    for i in range(1, 12 + 1):          # for (i を 1 から 12 まで 1 ずつ増やす)
        if mod(i, 2) == 0:              #   if (i mod 2 が 0 と等しい)
            s = s + 3 * d[i]            #     s ← s + 3 × d[i]
        else:                           #   else
            s = s + d[i]                #     s ← s + d[i]
        # endif
    # endfor
    return a(s)                         # return 空欄a


def spec_ok(d_list, r):
    """仕様（①②）を満たすか：0以上9以下で、s + r が10の倍数"""
    s = sum(v if (k + 1) % 2 == 1 else 3 * v for k, v in enumerate(d_list))
    return 0 <= r <= 9 and (s + r) % 10 == 0


OPTIONS = {
    "ア": (lambda s: 10 - mod(s, 10), 4),
    "イ": (lambda s: mod(10 - mod(s, 10), 10), 4),
    "ウ": (lambda s: mod(10 - mod(s, 10), 10), 6),
    "エ": (lambda s: mod(s, 10), 6),
}
EXAMPLE = [4, 9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
# 境界の入力：全部0（s=0）、全部9、s が10の倍数になる例、ほかいくつか
TESTS = [EXAMPLE, [0] * 12, [9] * 12, [1, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2],
         [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2], [5, 0] * 6]
# s が10の倍数になる入力が含まれることを確かめておく
assert any(sum(v if (k + 1) % 2 == 1 else 3 * v for k, v in enumerate(t)) % 10 == 0 for t in TESTS)

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ex = check_digit(Array(EXAMPLE), a)
    results = [(t, check_digit(Array(t), a)) for t in TESTS]
    bad = [(t, r) for t, r in results if not spec_ok(t, r)]
    ok = (ex == b) and not bad and spec_ok(EXAMPLE, ex)
    notes[mark] = (f"例の戻り値 {ex}（選択肢の b は {b}）"
                   + (f"；仕様違反 {bad}" if bad else "；他の入力では仕様を満たす"))
    if ok:
        correct.append(mark)
report(correct, notes)
