"""
alg-0013：最後に現れる位置の探索（findLast）
----------------------------------------------------------------
問題の要約：
  findLast(data, x) は，data の中で x が入っている要素のうち「最も大きい要素番号」を返す。
  見つからなければ 0 を返す。例：findLast({4, 2, 7, 2, 5}, 2) は 4。
  空欄 a（for の回し方）と b（return する値）の組合せを選ぶ。
確かめ方：
  各選択肢の a・b を当てはめた findLast を作り，問題文の例と境界の入力で実行して，
  「正しい答え」（Python で素直に求めた最大の要素番号）と比べる。
"""
from pseudo import Array, report


def make_range(a, n):
    """空欄 a：for の回し方を，要素番号の並び（1から）にして返す"""
    if a == "inc":   # 1 から dataの要素数 まで 1 ずつ増やす
        return range(1, n + 1)
    else:            # dataの要素数 から 1 まで 1 ずつ減らす
        return range(n, 0, -1)


def find_last(data, x, a, b):
    # ○整数型: findLast(整数型の配列: data, 整数型: x)
    # 整数型: i
    for i in make_range(a, data.length):   # for (i を {{a}})
        if data[i] == x:                   #   if (data[i] が x と等しい)
            return i if b == "i" else data[i]  # return {{b}}
    return 0                               # return 0


def expected(values, x):
    """正しい答え：x が入っている最大の要素番号（1から）。なければ 0"""
    ans = 0
    for k, v in enumerate(values, start=1):
        if v == x:
            ans = k
    return ans


OPTIONS = {
    "ア": ("inc", "i"),
    "イ": ("inc", "data[i]"),
    "ウ": ("dec", "i"),
    "エ": ("dec", "data[i]"),
}
# 問題文の例と，境界の入力（要素数1，見つからない，全部同じ値，先頭だけ・末尾だけ，空）
CASES = [
    ([4, 2, 7, 2, 5], 2),   # 問題文の例 → 4
    ([7], 7),               # 要素数1で見つかる → 1
    ([7], 3),               # 要素数1で見つからない → 0
    ([3, 3, 3], 3),         # 同じ値の並び → 3
    ([9, 1, 2], 9),         # 先頭だけ → 1
    ([1, 2, 9], 9),         # 末尾だけ → 3
    ([5, 6, 5, 8], 5),      # 偶数個 → 3
    ([], 1),                # 空 → 0
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [find_last(Array(v), x, a, b) for v, x in CASES]
        exp = [expected(v, x) for v, x in CASES]
        ok = got == exp
        notes[mark] = f"結果 {got}（正しい答え {exp}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
