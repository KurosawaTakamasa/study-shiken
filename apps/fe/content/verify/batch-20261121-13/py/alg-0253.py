# alg-0253：後ろに空きのある整列済みの配列 dst へ，整列済みの src を後ろから併合する
# 空欄 a・b に選択肢の式を入れて mergeInto を実行し，
#   (1) 最初の while を抜けた時点の dst が選択肢の c と一致するか
#   (2) 手続の最後で dst が全体を昇順に並べたものになるか（問題文の手続の説明）
# の両方を満たす選択肢を選ぶ。
import random
from pseudo import Array, report


def merge_into(dst, m, src, n, a, b):
    """擬似言語の mergeInto を書き直したもの。最初の while を抜けた時点の dst の写しも返す。"""
    i, j, k = m, n, m + n
    while i >= 1 and j >= 1:
        if a(dst, src, i, j):
            dst[k] = dst[i]
            i -= 1
        else:
            dst[k] = src[j]
            j -= 1
        k -= 1
    after_first = dst.to_list()
    guard = 0
    while b(i, j):
        dst[k] = src[j]
        j -= 1
        k -= 1
        guard += 1
        if guard > 1000:
            raise RuntimeError("無限ループ")
    return after_first, dst.to_list()


A_GT = lambda d, s, i, j: d[i] > s[j]
A_LT = lambda d, s, i, j: d[i] < s[j]
B_J = lambda i, j: j >= 1
B_I = lambda i, j: i >= 1

OPTIONS = {
    "ア": (A_GT, B_J, [4, 4, 5, 6, 7, 9]),
    "イ": (A_GT, B_I, [4, 4, 5, 6, 7, 9]),
    "ウ": (A_GT, B_J, [1, 4, 5, 6, 7, 9]),
    "エ": (A_GT, B_J, [1, 1, 1, 1, 0, 0]),
    "オ": (A_LT, B_J, [4, 6, 9, 1, 5, 7]),
    "カ": (A_LT, B_I, [4, 6, 9, 1, 5, 7]),
}

# 問題文の例と，自分で考えた境界の入力（src が全部小さい・全部大きい・同じ値・要素数1）
CASES = [
    ([4, 6, 9], [1, 5, 7]),
    ([1], [2]),
    ([2], [1]),
    ([5, 6, 7], [1, 2, 3]),      # src が全部小さい：2つ目の while が必要
    ([1, 2, 3], [5, 6, 7]),      # src が全部大きい
    ([3, 3, 3], [3, 3]),         # 同じ値
]
rnd = random.Random(253)
for _ in range(200):
    m, n = rnd.randint(1, 6), rnd.randint(1, 6)
    CASES.append((sorted(rnd.randint(0, 9) for _ in range(m)),
                  sorted(rnd.randint(0, 9) for _ in range(n))))

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        dst = Array([4, 6, 9, 0, 0, 0])
        after_first, final = merge_into(dst, 3, Array([1, 5, 7]), 3, a, b)
        c_ok = after_first == c
        sort_ok, bad = True, None
        for x, y in CASES:
            _, got = merge_into(Array(x + [0] * len(y)), len(x), Array(y), len(y), a, b)
            if got != sorted(x + y):
                sort_ok, bad = False, (x, y, got)
                break
        ok = c_ok and sort_ok
        notes[mark] = (f"例：最初の while の後 {after_first}（c と{'一致' if c_ok else '不一致'}），最後 {final}。"
                       + ("全ケースで昇順に併合" if sort_ok else f"併合に失敗する例 {bad}"))
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
