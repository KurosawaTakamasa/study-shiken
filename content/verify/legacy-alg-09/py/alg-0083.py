"""
alg-0083：二つの昇順の配列の共通要素の個数 countCommon（空欄 a・b）
  i・j で両方の配列を先頭から進め、等しければ数える。小さいほうを進めるのが正しい。
確かめ方：
  各選択肢で countCommon を書き直し、問題文の例と境界の入力（要素数1、共通なし、全部共通、
  片方が空、長さの違う配列）で、集合の積の個数と比べる。
  間違った側を進めると共通要素を飛ばすので、結果の違いで誤りを示す。
"""
from pseudo import Array, report


def count_common(a, b, cond, step):
    """cond(a,b,i,j) が空欄 a の条件式、step が空欄 b（"i" か "j" を増やす）"""
    i = 1                                   # 整数型: i ← 1
    j = 1                                   # 整数型: j ← 1
    cnt = 0                                 # 整数型: cnt ← 0
    loops = 0
    while i <= a.length and j <= b.length:  # while ((i ≦ aの要素数) and (j ≦ bの要素数))
        loops += 1
        if loops > 10000:
            raise RuntimeError("ループが終わらない")
        if a[i] == b[j]:                    # if (a[i] が b[j] と等しい)
            cnt = cnt + 1                   #   cnt ← cnt + 1
            i = i + 1                       #   i ← i + 1
            j = j + 1                       #   j ← j + 1
        elif cond(a, b, i, j):              # elseif (空欄a)
            i = i + 1                       #   i ← i + 1
        else:                               # else
            if step == "i":                 #   空欄b
                i = i + 1
            else:
                j = j + 1
        # endif
    # endwhile
    return cnt                              # return cnt


OPTIONS = {
    "ア": (lambda a, b, i, j: a[i] < b[j], "i"),
    "イ": (lambda a, b, i, j: a[i] < b[j], "j"),
    "ウ": (lambda a, b, i, j: a[i] > b[j], "i"),
    "エ": (lambda a, b, i, j: a[i] > b[j], "j"),
}
INPUTS = [
    ([1, 3, 5, 8], [2, 3, 8, 9]),     # 問題文の例 → 2
    ([5], [5]),                       # 要素数1・共通
    ([5], [6]),                       # 要素数1・共通なし
    ([1, 2, 3], [1, 2, 3]),           # 全部共通
    ([1, 2, 3], []),                  # 片方が空
    ([2, 4, 6, 8, 10], [1, 4, 10]),   # 長さが違う
    ([10, 20, 30], [1, 2, 3, 30]),    # b の先頭が小さい
    ([1, 2, 3, 30], [10, 20, 30]),    # a の先頭が小さい
]
CASES = [(x, y, len(set(x) & set(y))) for x, y in INPUTS]

correct, notes = [], {}
for mark, (cond, step) in OPTIONS.items():
    got, ok = [], True
    for x, y, want in CASES:
        try:
            r = count_common(Array(x), Array(y), cond, step)
        except Exception as e:
            r = f"エラー({e})"
        got.append(r)
        if r != want:
            ok = False
    notes[mark] = f"結果 {got}（期待 {[w for _, _, w in CASES]}）"
    if ok:
        correct.append(mark)
report(correct, notes)
