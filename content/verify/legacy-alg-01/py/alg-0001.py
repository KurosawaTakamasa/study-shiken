"""
alg-0001：配列の逆順（reverse）
  空欄 a（for の終わりの値）と b（入れ替える相手の要素番号）の組合せを選ぶ問題。
確かめ方：
  4つの選択肢を空欄に入れた reverse をそれぞれ実行し、
  問題文の例 {1,2,3,4,5} → {5,4,3,2,1} と、偶数個・1個・同じ値の並びなどの境界の入力で、
  逆順になるかを調べる。範囲の外の要素番号を使ったら PseudoIndexError で誤りと分かる。
"""
from pseudo import Array, div, report


def reverse(data, a, b):
    """空欄 a・b に選択肢の式を入れた reverse。data は pseudo.Array（要素番号は1から）"""
    n = data.length                          # 整数型: n ← dataの要素数
    for i in range(1, a(n) + 1):             # for (i を 1 から a まで 1 ずつ増やす)
        tmp = data[i]                        #   tmp ← data[i]
        data[i] = data[b(n, i)]              #   data[i] ← data[b]
        data[b(n, i)] = tmp                  #   data[b] ← tmp
    return data                              # return data


OPTIONS = {
    "ア": (lambda n: n, lambda n, i: n - i),
    "イ": (lambda n: n, lambda n, i: n - i + 1),
    "ウ": (lambda n: div(n, 2), lambda n, i: n - i),
    "エ": (lambda n: div(n, 2), lambda n, i: n - i + 1),
}
# (入力, 期待する出力)。先頭は問題文の例。残りは自分で考えた境界の入力
CASES = [
    ([1, 2, 3, 4, 5], [5, 4, 3, 2, 1]),
    ([1, 2, 3, 4], [4, 3, 2, 1]),
    ([7], [7]),
    ([], []),
    ([3, 3, 3], [3, 3, 3]),
    ([9, 8], [8, 9]),
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = []
    try:
        for x, _ in CASES:
            got.append(reverse(Array(x), a, b).to_list())
        ok = got == [y for _, y in CASES]
        notes[mark] = f"結果 {got}" + ("（すべて逆順）" if ok else "（逆順にならない入力がある）")
    except Exception as e:
        ok = False
        notes[mark] = f"実行時エラー（{len(got)+1}番目の入力 {CASES[len(got)][0]}）：{e}"
    print(mark, notes[mark])
    if ok:
        correct.append(mark)
report(correct, notes)
