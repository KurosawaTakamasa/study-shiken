"""
alg-0181（重さの上限の中で価値の合計を最大にする荷物の選び方：一次元の表を後ろから更新する動的計画法）の
トレース表を作るプログラム。
空欄 a に正解（w を limit から wt[i] まで 1 ずつ減らす），空欄 b に正解（dp[w − wt[i]] + val[i]）を入れて
maxValue({3, 2, 4}, {5, 3, 6}, 8) を動かし，品物を1個処理し終えるたびに，
品物の番号・重さ・価値・配列 dp の内容を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが「各品物は1個まで」の最大の価値を返すことを，
全ての選び方を調べる方法（総当たり）と比べて assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(a):
    return "{" + ", ".join(str(v) for v in a) + "}"


DEC = "w を limit から wt[i] まで 1 ずつ減らす"
INC = "w を wt[i] から limit まで 1 ずつ増やす"
B_OK = "dp[w − wt[i]] + val[i]"
B_ONE = "dp[w − 1] + val[i]"


def max_value(wt_list, val_list, limit, a=DEC, b=B_OK, trace=False):
    """擬似言語の関数 maxValue。dp だけ要素番号が 0 から始まる（dp[0]〜dp[limit]）"""
    wt, val = Array(wt_list), Array(val_list)
    dp = Array.of_length(limit + 1, 0, base=0)
    for i in range(1, wt.length + 1):
        ws = range(limit, wt[i] - 1, -1) if a == DEC else range(wt[i], limit + 1)
        for w in ws:
            v = (dp[w - wt[i]] if b == B_OK else dp[w - 1]) + val[i]
            if v > dp[w]:
                dp[w] = v
        if trace:
            emit([i, wt[i], val[i], fmt(dp)])
    return dp[limit]


def brute(wt, val, limit):
    """各品物を「入れる・入れない」の全ての組合せで調べた最大の価値（確かめ用）"""
    best = 0
    for pick in itertools.product([0, 1], repeat=len(wt)):
        if sum(w for w, p in zip(wt, pick) if p) <= limit:
            best = max(best, sum(v for v, p in zip(val, pick) if p))
    return best


WT, VAL, LIMIT = [3, 2, 4], [5, 3, 6], 8
CORRECT = max_value(WT, VAL, LIMIT, trace=True)
assert CORRECT == 11 == brute(WT, VAL, LIMIT)

CHOICES = {
    "ア": (DEC, B_OK, 11),
    "イ": (DEC, B_OK, 13),
    "ウ": (DEC, B_ONE, 14),
    "エ": (INC, B_OK, 11),
    "オ": (INC, B_OK, 13),
}
# 誤りの選択肢の値が，どの誤りから来るかを確かめる
assert max_value(WT, VAL, LIMIT, a=INC) == 13  # 同じ品物を何個も入れた値（イ・オの c）
assert max_value(WT, VAL, LIMIT, b=B_ONE) == 14  # dp[w − 1] を使った値（ウの c）


def always_right(a, b):
    """a と b の組合せが，いろいろなデータで総当たりの結果と一致するか"""
    rnd = random.Random(181)
    for _ in range(300):
        n = rnd.randint(1, 5)
        wt = [rnd.randint(1, 6) for _ in range(n)]
        val = [rnd.randint(1, 9) for _ in range(n)]
        limit = rnd.randint(max(wt), 12)  # どの品物の重さも上限以下（問題文の前提）
        if max_value(wt, val, limit, a, b) != brute(wt, val, limit):
            return False
    return True


ok = [k for k, (a, b, c) in CHOICES.items() if always_right(a, b) and max_value(WT, VAL, LIMIT, a, b) == c == CORRECT]
assert ok == ["ア"], ok
# プログラムが誤りの選択肢は，この問題のデータでも正しい値にならない
for k, (a, b, c) in CHOICES.items():
    if (a, b) != (DEC, B_OK):
        assert max_value(WT, VAL, LIMIT, a, b) != CORRECT, k
