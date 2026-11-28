"""
alg-0082（番兵を使った線形探索）を確かめ，トレース表を作るプログラム。
(1) 関数 find の空欄の4つの選択肢を，ランダムな配列で「x と等しい最初の要素番号（なければ 0）」と比べ，
    正しく動く選択肢を report で出力します（前の検証で作った確かめを活かしたもの）。
(2) 正解（ア：i > n）を入れて，解説の例 data ＝ {4, 7, 2}（n ＝ 3）で x ＝ 2 と x ＝ 5 を探し，
    while の判定の1回ごとに，x・i・data[i]・判定・処理を，トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, report


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


conds = {"ア": lambda i, n: i > n, "イ": lambda i, n: i == n, "ウ": lambda i, n: i >= n, "エ": lambda i, n: i < n}


def find(data, x, cond, trace=False):
    """擬似言語の関数 find。cond は空欄に入れる条件。trace が True のときトレース表の行を出力する"""
    n = data.length
    i = 1
    data.append(x)  # 番兵
    while data[i] != x:
        if trace:
            emit([x, i, data[i], "はい", f"i ← {i + 1}"])
        i = i + 1
    if cond(i, n):
        if trace:
            emit([x, i, data[i], "いいえ", f"{i} > {n} は真 → 0 を返す"])
        return 0
    if trace:
        emit([x, i, data[i], "いいえ", f"{i} > {n} は偽 → {i} を返す"])
    return i


def expect(lst, x):
    """正しい答え：x と等しい最初の要素番号（なければ 0）"""
    return lst.index(x) + 1 if x in lst else 0


# (2) トレース表（正解ア）
assert find(Array([4, 7, 2]), 2, conds["ア"], trace=True) == 3
assert find(Array([4, 7, 2]), 5, conds["ア"], trace=True) == 0

# 副作用の確認：呼出し元の配列の要素数が1増え，末尾に x が残る
d = Array([4, 7, 2])
find(d, 5, conds["ア"])
assert d.to_list() == [4, 7, 2, 5]

# (1) 選択肢ごとの確かめ
random.seed(1)
ok = []
det = {}
for sym, c in conds.items():
    good = True
    for _ in range(3000):
        lst = [random.randint(0, 5) for _ in range(random.randint(0, 6))]
        x = random.randint(0, 5)
        if find(Array(lst), x, c) != expect(lst, x):
            good = False
            break
    det[sym] = "すべて一致" if good else f"不一致 {lst},{x}"
    if good:
        ok.append(sym)
report(ok, det)
