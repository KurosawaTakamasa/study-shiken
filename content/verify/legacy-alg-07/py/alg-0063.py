"""
alg-0063：前日より最高気温が高かった日の日数を数える関数 countUp
  空欄 a：for の範囲（「1 から tの要素数」など）
  空欄 b：countUp({20, 22, 22, 19, 23, 25, 26}) の戻り値
確かめ方：
  各選択肢の a を for の範囲に入れて実行し、
  (1) 配列の領域外（t[0] など）を参照しないこと（pseudo.Array はその場でエラーにする）
  (2) 最終日（最後の要素）まで比べていること（手で数えた期待値と一致すること）
  (3) 例の戻り値が選択肢の b と一致すること
  の3つをすべて満たす選択肢を正解とする。
"""
from pseudo import Array, report


def count_up(t, start, end_fn):
    # ○整数型: countUp(整数型の配列: t)
    cnt = 0                                   # 整数型: cnt ← 0
    for i in range(start, end_fn(t.length) + 1):  # for (i を a まで 1 ずつ増やす)
        if t[i] > t[i - 1]:                   #   if (t[i] > t[i − 1])
            cnt = cnt + 1                     #     cnt ← cnt + 1
    return cnt                                # return cnt


def expected(lst):
    # 期待値：前日（1つ前の要素）より大きい日を素直に数える（Python で独立に計算）
    return sum(1 for j in range(1, len(lst)) if lst[j] > lst[j - 1])


OPTIONS = {
    "ア": (1, lambda n: n, 4),
    "イ": (2, lambda n: n, 3),
    "ウ": (2, lambda n: n, 4),
    "エ": (2, lambda n: n - 1, 3),
}
EXAMPLE = [20, 22, 22, 19, 23, 25, 26]
# 境界：要素数1、同じ値の並び、最後の日だけ上がる、単調増加、単調減少
CASES = [EXAMPLE, [5], [3, 3, 3], [5, 4, 9], [1, 2, 3, 4], [4, 3, 2, 1]]

correct, notes = [], {}
for mark, (start, end_fn, b) in OPTIONS.items():
    try:
        got = [count_up(Array(x), start, end_fn) for x in CASES]
        exp = [expected(x) for x in CASES]
        ok = got == exp and got[0] == b
        notes[mark] = f"結果 {got}（期待 {exp}）、例の戻り値 {got[0]}、選択肢の b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
