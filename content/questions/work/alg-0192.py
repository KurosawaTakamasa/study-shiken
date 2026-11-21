"""
alg-0192（2分探索木からの節の削除：右の部分木の最小の節で置き換える）のトレース表を作るプログラム。
root ← remove(root, 50) を動かし，関数 remove が呼び出されるたびに，
呼出しの順番・引数 p・val[p]・引数 x・その呼出しで行う処理を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，正しく削除でき，前順の走査の結果も合うこと，
誤りの選択肢はどれも条件を満たさないことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


VAL = [50, 30, 80, 20, 40, 60, 90, 55, 58]
LEFT = [2, 4, 6, 0, 0, 8, 0, 0, 0]
RIGHT = [3, 5, 7, 0, 0, 0, 0, 9, 0]


def run(x, a="left[m]", b="val[m]", trace=False):
    """
    擬似言語のプログラムを，そのまま書き直したもの。root ← remove(root, x) の後，order(root) の出力を返す。
      a … 空欄 a。"left[m]"：left[m] が 0 と等しくない，"right[m]"：right[m] が 0 と等しくない，"m"：m が 0 と等しくない
      b … 空欄 b。"val[m]" か "x"
    """
    val, left, right = Array(VAL), Array(LEFT), Array(RIGHT)
    calls = {"n": 0}

    def cond(m):
        if a == "left[m]":
            return left[m] != 0
        if a == "right[m]":
            return right[m] != 0
        return m != 0

    def remove(p, x):
        calls["n"] += 1
        no = calls["n"]
        if p == 0:
            if trace:
                emit([no, p, "−", x, "0 を返す"])
            return 0
        if x < val[p]:
            if trace:
                emit([no, p, val[p], x, "左の部分木から削除する"])
            left[p] = remove(left[p], x)
        elif x > val[p]:
            if trace:
                emit([no, p, val[p], x, "右の部分木から削除する"])
            right[p] = remove(right[p], x)
        else:
            if left[p] == 0:
                if trace:
                    emit([no, p, val[p], x, f"左の子がないので，右の子の節番号 {right[p]} を返す"])
                return right[p]
            elif right[p] == 0:
                if trace:
                    emit([no, p, val[p], x, f"右の子がないので，左の子の節番号 {left[p]} を返す"])
                return left[p]
            m = right[p]
            while cond(m):
                m = left[m]
            if trace:
                emit([no, p, val[p], x, f"子が二つ。m ＝ {m}（値 {val[m]}）を写し，右の部分木から {val[m]} を削除する"])
            val[p] = val[m]
            right[p] = remove(right[p], val[m] if b == "val[m]" else x)
        return p

    out = []

    def order(p):
        if p == 0:
            return
        out.append(val[p])
        order(left[p])
        order(right[p])

    root = remove(1, x)
    order(root)
    return out


def is_bst_preorder(seq):
    """前順の並びが，2分探索木（左は小さい，右は大きい）の前順としてあり得るかを確かめる"""
    idx = 0

    def build(lo, hi):
        # lo より大きく hi より小さい値が続く限り，節として読み進める
        nonlocal idx
        if idx >= len(seq) or not (lo < seq[idx] < hi):
            return
        v = seq[idx]
        idx += 1
        build(lo, v)
        build(v, hi)

    build(float("-inf"), float("inf"))
    return idx == len(seq)


CORRECT = run(50, trace=True)
assert CORRECT == [55, 30, 20, 40, 80, 60, 58, 90]
# 正しい削除：残りの値がちょうど元の値から 50 を除いたもので，2分探索木になっている
assert sorted(CORRECT) == sorted(v for v in VAL if v != 50) and is_bst_preorder(CORRECT)

# 読み違えたときの結果（誤りの選択肢の元）
DUP = run(50, b="x")
assert DUP == [55, 30, 20, 40, 80, 60, 55, 58, 90]  # 写しただけで，元の節（値 55）が残る
LOST = [55, 30, 20, 40, 80, 60, 90]  # 最小の節を外すときに，その右の子（58）を失う
LEFTMIN = [20, 30, 40, 80, 60, 55, 58, 90]  # 左の部分木の最小の値（20）で置き換えた


def outcome(a, b):
    try:
        return run(50, a, b)
    except PseudoIndexError:
        return "エラー"


# a を「right[m] が 0 と等しくない」にすると，最小の節（55）まで進まずに節6（値 60）で止まり，2分探索木でなくなる
WRONG_A = outcome("right[m]", "val[m]")
assert WRONG_A == [60, 30, 20, 40, 80, 55, 58, 90] and not is_bst_preorder(WRONG_A)

# 解答群（a，b，c）。正解の組合せだけが「実行した結果が c と等しく，c が正しい削除の結果である」
P = CORRECT
CHOICES = {
    "ア": ("left[m]", "x", P),
    "イ": ("left[m]", "val[m]", LOST),
    "ウ": ("left[m]", "val[m]", P),
    "エ": ("left[m]", "val[m]", LEFTMIN),
    "オ": ("right[m]", "val[m]", P),
    "カ": ("right[m]", "x", DUP),
}
ok = [label for label, (a, b, c) in CHOICES.items() if outcome(a, b) == c]
assert ok == ["ウ"], ok
