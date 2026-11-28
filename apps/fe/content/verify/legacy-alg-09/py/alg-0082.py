"""
alg-0082：番兵を使った線形探索
  関数 find(data, x) は x と等しい最初の要素の要素番号を返し、なければ 0 を返す。
  探索の前に data の末尾に x（番兵）を追加するので、while は必ず止まる。
  空欄は「見つからなかった」と判定する if の条件。

確かめ方：
  空欄に各選択肢の条件を入れた find を、Array（要素番号1から）で書き直して実行し、
  「先頭・途中・末尾で見つかる」「見つからない」「要素数1」「同じ値が並ぶ」などの入力で、
  期待どおりの戻り値になるかを比べる。
"""
from pseudo import Array, report


def find(data_list, x, cond):
    """cond(i, n) に空欄の条件を入れた find。data_list は Python の list（中で Array にする）"""
    data = Array(data_list)
    n = data.length            # 整数型: n ← dataの要素数
    i = 1                      # 整数型: i ← 1
    data.append(x)             # dataの末尾 に x を追加する（番兵）
    while data[i] != x:        # while (data[i] が x と等しくない)
        i = i + 1              #   i ← i + 1
    if cond(i, n):             # if (空欄)
        return 0               #   return 0
    return i                   # return i


OPTIONS = {
    "ア": lambda i, n: i > n,
    "イ": lambda i, n: i == n,
    "ウ": lambda i, n: i >= n,
    "エ": lambda i, n: i < n,
}

# (data, x, 期待する戻り値)
CASES = [
    ([3, 5, 7, 9], 3, 1),      # 先頭で見つかる
    ([3, 5, 7, 9], 7, 3),      # 途中で見つかる
    ([3, 5, 7, 9], 9, 4),      # 末尾（n 番目）で見つかる
    ([3, 5, 7, 9], 4, 0),      # 見つからない
    ([5], 5, 1),               # 要素数1・見つかる
    ([5], 6, 0),               # 要素数1・見つからない
    ([2, 2, 2], 2, 1),         # 同じ値の並び（最初の要素番号）
    ([], 1, 0),                # 空の配列
]

correct, notes = [], {}
for mark, cond in OPTIONS.items():
    try:
        got = [find(d, x, cond) for d, x, _ in CASES]
        exp = [e for _, _, e in CASES]
        ok = got == exp
        bad = [(d, x, g, e) for (d, x, e), g in zip(CASES, got) if g != e]
        notes[mark] = "全ケース一致" if ok else f"不一致（data, x, 結果, 期待）：{bad}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])

report(correct, notes)
