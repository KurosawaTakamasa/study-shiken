"""
alg-0131（2分探索木で範囲内の値を数える再帰）のトレース表を作るプログラム。
関数 countRange の空欄 a に正解（countRange(right[p], lo, hi)）を入れて countRange(1, 28, 62) を動かし、
呼出しの1回ごと（呼ばれた順）に、呼出しの番号（cnt）・節番号 p・節の値・どの処理に進んだかを、トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち正解（イ）だけが問題文の条件を満たすことを assert で確かめます（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


# 表1 の2分探索木（節番号 1〜12）
val = Array([40, 20, 60, 10, 30, 50, 70, 25, 35, 45, 65, 5])
left = Array([2, 4, 6, 12, 8, 10, 11, 0, 0, 0, 0, 0])
right = Array([3, 5, 7, 0, 9, 0, 0, 0, 0, 0, 0, 0])

cnt = 0


def count_range(p, lo, hi, use_right, trace=False):
    """use_right が True なら空欄 a は countRange(right[p], lo, hi)、False なら countRange(left[p], lo, hi)"""
    global cnt
    cnt += 1
    if p == 0:
        if trace:
            emit([cnt, 0, "－", "p ＝ 0 なので 0 を返す"])
        return 0
    if val[p] < lo:
        if trace:
            emit([cnt, p, val[p], f"{val[p]} < {lo} なので右の部分木だけへ"])
        return count_range(right[p] if use_right else left[p], lo, hi, use_right, trace)
    elif val[p] > hi:
        if trace:
            emit([cnt, p, val[p], f"{val[p]} > {hi} なので左の部分木だけへ"])
        return count_range(left[p], lo, hi, use_right, trace)
    else:
        if trace:
            emit([cnt, p, val[p], "範囲内なので数えて左右の部分木へ"])
        return 1 + count_range(left[p], lo, hi, use_right, trace) + count_range(right[p], lo, hi, use_right, trace)


def run(lo, hi, use_right, trace=False):
    global cnt
    cnt = 0
    r = count_range(1, lo, hi, use_right, trace)
    return r, cnt


r, c = run(28, 62, True, trace=True)
assert (r, c) == (6, 17)

# 表1 が2分探索木の条件（左の部分木 < 節の値 ≦ 右の部分木）を満たすことを確かめる
def values(p):
    if p == 0:
        return []
    return values(left[p]) + [val[p]] + values(right[p])


assert values(1) == sorted(val.to_list())

OPTIONS = {
    "ア": (True, 10),
    "イ": (True, 17),
    "ウ": (True, 25),
    "エ": (False, 14),
    "オ": (False, 17),
}
ok = []
for k, (use_right, b) in OPTIONS.items():
    # a で、いろいろな範囲について正しい個数を返すか、かつ countRange(1, 28, 62) の呼出し回数が b か
    good_a = all(
        run(lo, hi, use_right)[0] == sum(1 for v in val if lo <= v <= hi)
        for lo in range(0, 80, 3)
        for hi in range(lo, 80, 4)
    )
    if good_a and run(28, 62, use_right)[1] == b:
        ok.append(k)
assert ok == ["イ"], ok
# 誤りの a（left）では countRange(1, 28, 62) は 4 を返し、呼出しは 14 回
assert run(28, 62, False) == (4, 14)
# 選択肢アの 10 は、p が 0 の呼出し（7回）を数えなかった場合
cnt_nonzero = 0


def count_nonzero_calls(p, lo, hi):
    """p が 0 でない呼出しだけを数える（正解の a で動かす）"""
    global cnt_nonzero
    if p == 0:
        return
    cnt_nonzero += 1
    if val[p] < lo:
        count_nonzero_calls(right[p], lo, hi)
    elif val[p] > hi:
        count_nonzero_calls(left[p], lo, hi)
    else:
        count_nonzero_calls(left[p], lo, hi)
        count_nonzero_calls(right[p], lo, hi)


count_nonzero_calls(1, 28, 62)
assert cnt_nonzero == 10
