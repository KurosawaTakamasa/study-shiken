"""
alg-0104：得点の順位付け
  関数 ranking は score の各要素について「自分より得点が高い生徒の人数 + 1」を順位として返す。
  空欄 a（if の条件）と，ranking({70, 85, 70, 90, 60}) の戻り値 b の組合せを選ぶ。

確かめ方：
  空欄 a に各選択肢の条件式を入れて ranking を実行し，
  (1) 問題文の定義（自分より高い人数 + 1）で求めた正しい順位と一致するか
  (2) 例の入力の戻り値が選択肢の b と一致するか
  の両方を満たすものを正解とする。例のほか，要素数1・全員同点・同点を含む並びなどでも試す。
"""
from pseudo import Array, report


def ranking(score, cond):
    """cond(score, i, j) が空欄 a の条件式"""
    n = score.length                         # 整数型: n ← scoreの要素数
    rank = Array.of_length(n, 1)             # 整数型の配列: rank ← {n個の 1}
    for i in range(1, n + 1):                # for (i を 1 から n まで 1 ずつ増やす)
        for j in range(1, n + 1):            #   for (j を 1 から n まで 1 ずつ増やす)
            if cond(score, i, j):            #     if (a)
                rank[i] = rank[i] + 1        #       rank[i] ← rank[i] + 1
    return rank                              # return rank


def expected(scores):
    """問題文の定義どおりの順位：自分より得点が高い生徒の人数 + 1"""
    return [sum(1 for t in scores if t > s) + 1 for s in scores]


OPTIONS = {
    "ア": (lambda s, i, j: s[j] < s[i], [2, 4, 2, 5, 1]),
    "イ": (lambda s, i, j: s[j] > s[i], [3, 2, 3, 1, 5]),
    "ウ": (lambda s, i, j: s[j] > s[i], [3, 2, 4, 1, 5]),
    "エ": (lambda s, i, j: s[j] >= s[i], [4, 2, 4, 1, 5]),   # ≧
}
EXAMPLE = [70, 85, 70, 90, 60]
CASES = [EXAMPLE, [50], [80, 80, 80], [10, 20, 30, 40], [40, 30, 30, 10],
         [-5, 0, -5], [60, 70, 70, 90, 90]]   # レビューで追加：負の数，最後の2人が同点で1位

correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    got_all = [ranking(Array(c), cond).to_list() for c in CASES]
    a_ok = all(g == expected(c) for g, c in zip(got_all, CASES))
    got_ex = got_all[0]
    b_ok = got_ex == b
    notes[mark] = (f"例の戻り値 {got_ex}（選択肢 b {b}：{'一致' if b_ok else '不一致'}）、"
                   f"全テストで定義どおりの順位か：{a_ok}、各ケースの結果 {got_all}")
    if a_ok and b_ok:
        correct.append(mark)
report(correct, notes)
