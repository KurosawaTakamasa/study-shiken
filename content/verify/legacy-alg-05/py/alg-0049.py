"""
alg-0049：指定した値の要素を取り除いて詰める の検証

■ 問題の要約
  removeAll(data, x) は x と等しい要素を取り除き、残りを元の順で data の先頭から詰め、残った個数を返す。
  x と等しくない要素を見つけたら k ← k + 1 してから data[a] ← data[b] で格納する。

■ 確かめ方
  空欄 a・b に各選択肢を入れ、pseudo.py の Array（要素番号は1から）で実行する。
  戻り値 k と、先頭 k 要素が「x 以外の要素を元の順に並べたもの」と一致するかを、
  問題文の例と境界の入力（要素数1、全部 x、x がない、先頭・末尾が x など）で調べる。
"""
from pseudo import Array, report


def removeAll(data, x, a, b):
    k = 0                                    # 整数型: k ← 0
    for i in range(1, data.length + 1):      # for (i を 1 から dataの要素数 まで 1 ずつ増やす)
        if data[i] != x:                     #   if (data[i] が x と等しくない)
            k = k + 1                        #     k ← k + 1
            data[a(i, k)] = data[b(i, k)]    #     data[a] ← data[b]
    return k                                 # return k


OPTIONS = {
    "ア": (lambda i, k: i, lambda i, k: i),
    "イ": (lambda i, k: i, lambda i, k: k),
    "ウ": (lambda i, k: k, lambda i, k: i),
    "エ": (lambda i, k: k + 1, lambda i, k: i),
}
CASES = [
    ([3, 1, 3, 2, 3], 3),   # 問題文の例 → {1, 2}、2
    ([5], 5), ([5], 4),     # 要素数1
    ([2, 2, 2], 2),         # 全部 x
    ([1, 2, 3, 4], 9),      # x がない
    ([9, 1, 2, 9], 9),      # 先頭と末尾が x
    ([1, 9, 9, 2, 3], 9),   # x が続く
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    results, ok = [], True
    for vals, x in CASES:
        exp = [v for v in vals if v != x]
        try:
            d = Array(vals)
            k = removeAll(d, x, a, b)
            head = d.to_list()[:k]
            good = (k == len(exp)) and head == exp
            results.append(f"{vals},x={x}→k={k},先頭={head}{'' if good else '（誤り：正しくは ' + str(exp) + '）'}")
        except Exception as e:
            good = False
            results.append(f"{vals},x={x}→実行時エラー：{e}")
        ok = ok and good
    notes[mark] = "; ".join(results)
    print(mark, notes[mark])
    if ok:
        correct.append(mark)
report(correct, notes)
