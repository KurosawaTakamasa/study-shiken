"""
alg-0267（輪になった人のうち k 人目ごとに抜けていく順番：数え終わらない人をキューの末尾に回す）のトレース表を作るプログラム。
空欄 a に正解（c = k）を入れて leaveOrder(7, 3) を動かし，人が抜けるたびに
何人目に抜けたか・抜けた人・抜けた直後のキュー q の内容 を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，いろいろな n，k で「輪を数えて k 人目を抜く」素直な方法と一致し，
かつ b の値（戻り値の4番目の要素）とも合うことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


A = {
    "c = k − 1": lambda c, k: c == k - 1,
    "c = k": lambda c, k: c == k,
}


def leave_order(n, k, a, trace=False):
    """問題文のプログラム"""
    q = Array([])
    order = Array([])
    c = 0
    for i in range(1, n + 1):
        q.append(i)
    while q.length > 0:
        x = q[1]
        q.remove_first()
        c = c + 1
        if A[a](c, k):
            order.append(x)
            c = 0
            if trace:
                emit([order.length, x, fmt(q)])
        else:
            q.append(x)
    return order.to_list()


def reference(n, k):
    """輪を表す list で，今の位置から k 人目を取り除くことを繰り返す（確かめ用）"""
    ring = list(range(1, n + 1))
    pos, out = 0, []
    while ring:
        pos = (pos + k - 1) % len(ring)
        out.append(ring.pop(pos))
    return out


def counted_with_left(n, k):
    """誤解：抜けた人の席も数え続ける（1周 n 人の輪の上で k，2k，3k，… 番目の席の人が抜けると考える）"""
    return [(k * t - 1) % n + 1 for t in range(1, n + 1)]


CA = "c = k"
ORDER = leave_order(7, 3, CA, trace=True)
assert ORDER == reference(7, 3) == [3, 6, 2, 7, 5, 1, 4], ORDER
# 問題文の例
assert leave_order(5, 2, CA) == [2, 4, 1, 5, 3]

CHOICES = {
    "ア": ("c = k − 1", 1),
    "イ": ("c = k − 1", 6),
    "ウ": ("c = k", 2),
    "エ": ("c = k", 5),
    "オ": ("c = k", 7),
}
# 誤りの選択肢が，どの誤解から来るかを確かめる（choiceNotes の根拠）
wrong = leave_order(7, 3, "c = k − 1")
assert wrong == [2, 4, 6, 1, 5, 3, 7], wrong
assert wrong[3] == CHOICES["ア"][1]   # c = k − 1 だと2人目ごとに抜け，4番目は 1
assert wrong[2] == CHOICES["イ"][1]   # その3番目と取り違えた値
assert ORDER[2] == CHOICES["ウ"][1]   # 正しい順番の3番目と取り違えた値
assert counted_with_left(7, 3)[3] == CHOICES["エ"][1]  # 抜けた人の席も数える誤解（3，6，2，5，…）
assert counted_with_left(7, 3) == [3, 6, 2, 5, 1, 4, 7]

# 空欄 a は，いろいろな n，k で素直な方法と一致するものでなければならない
# （k は2以上で確かめる。k が 1 のとき c = k − 1 は c = 0 となって成り立たず，繰返しが終わらないため）
ok_a = [a for a in A if all(leave_order(n, k, a) == reference(n, k) for n in range(1, 12) for k in range(2, 8))]
assert ok_a == [CA], ok_a
hit = [key for key, (a, b) in CHOICES.items() if a in ok_a and b == reference(7, 3)[3]]
assert hit == ["オ"], hit
