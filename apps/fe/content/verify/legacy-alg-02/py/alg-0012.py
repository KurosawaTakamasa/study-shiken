"""
alg-0012：2分探索木と前順の走査（検証用）

■ 問題の要約
  配列 val・left・right で表した2分探索木に、50, 30, 70, 20, 40, 60, 80, 35 の順で add した後、
  order(1) を呼ぶと、どの順に値が出力されるかを選ぶ。
  order は「自分の値を出力 → 左の部分木 → 右の部分木」の順（前順・先行順）にたどる。

■ 確かめ方
  擬似言語の add・order を一行ずつ Python に書き直し（配列は1から数える pseudo.Array）、
  実際に出力された並びと、解答群の4つの並びを比べる。
  境界の入力（節1個、同じ値の並び、昇順の並び）でも order が前順になっていることを確かめる。
"""
import sys
from pseudo import Array, report

sys.setrecursionlimit(10000)

# 大域: 整数型の配列: val ← {} / left ← {} / right ← {}（要素数0の配列）
val = Array()
left = Array()
right = Array()


def reset():
    """大域の配列を空に戻す（入力を変えて何度も試すため）"""
    global val, left, right
    val, left, right = Array(), Array(), Array()


def add(x):
    # valの末尾 に x を追加する / leftの末尾・rightの末尾 に 0 を追加する
    val.append(x)
    left.append(0)
    right.append(0)
    k = val.length                 # k ← valの要素数（追加した節の節番号）
    if k == 1:                     # if (k が 1 と等しい) return
        return
    p = 1                          # p ← 1
    while True:                    # while (true)
        if x < val[p]:             #   if (x < val[p])
            if left[p] == 0:       #     if (left[p] が 0 と等しい)
                left[p] = k        #       left[p] ← k
                return
            p = left[p]            #     p ← left[p]
        else:
            if right[p] == 0:      #     if (right[p] が 0 と等しい)
                right[p] = k       #       right[p] ← k
                return
            p = right[p]           #     p ← right[p]


def order(p, out):
    """○order(整数型: p)。出力は out（Python の list）に順に追加して記録する"""
    if p == 0:                     # if (p が 0 と等しい) return
        return
    out.append(val[p])             # val[p] を出力する
    order(left[p], out)            # order(left[p])
    order(right[p], out)           # order(right[p])


def run(values):
    reset()
    for x in values:
        add(x)
    out = []
    order(1, out)
    return out


# 問題文の呼び出し
main = run([50, 30, 70, 20, 40, 60, 80, 35])
print("問題文の入力での出力：", main)

# 境界の入力（出力の性質を確かめる）
print("節1個 [5] →", run([5]))                       # [5]
print("同じ値 [3,3,3] →", run([3, 3, 3]))            # 同じ値は右へ：[3,3,3]
print("昇順 [1,2,3,4] →", run([1, 2, 3, 4]))         # 右に一直線：[1,2,3,4]
print("降順 [4,3,2,1] →", run([4, 3, 2, 1]))         # 左に一直線：[4,3,2,1]
print("木 [2,1,3] →", run([2, 1, 3]))                # 前順：[2,1,3]
assert run([2, 1, 3]) == [2, 1, 3]
assert run([5]) == [5]

OPTIONS = {
    "ア": [20, 30, 35, 40, 50, 60, 70, 80],   # 中順（小さい順）の並び
    "イ": [50, 30, 70, 20, 40, 60, 80, 35],   # 追加した順（幅優先に近い）
    "ウ": [50, 30, 20, 40, 35, 70, 60, 80],   # 前順
    "エ": [20, 35, 40, 30, 60, 80, 70, 50],   # 後順
}

correct, notes = [], {}
for mark, seq in OPTIONS.items():
    ok = seq == main
    notes[mark] = f"選択肢 {seq} / 実際の出力 {main} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
