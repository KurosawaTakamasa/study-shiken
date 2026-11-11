"""
alg-0088（作業の実行順序・トポロジカルソート）のトレース表を作るプログラム。
手続 order を動かし，キューから取り出して出力した作業 v ごとに，
cnt の変化と処理後の queue を1行ずつ出力する（最初の行は，cnt が0の作業を入れた直後）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


# 整数型配列の配列：外側は Array（要素番号1から），内側も Array にする
after = Array([Array([4]), Array([5]), Array([2, 6]), Array([5]), Array([6]), Array([])])
cnt = Array([0, 1, 0, 1, 2, 2])


def show(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def order():
    queue = Array([])
    result = []
    for v in range(1, 7):
        if cnt[v] == 0:
            queue.append(v)
    out(["（開始）", "", show(queue)])
    while queue.length > 0:
        v = queue[1]
        queue.remove_first()
        result.append(v)
        changes = []
        for k in range(1, after[v].length + 1):
            w = after[v][k]
            changes.append(f"cnt[{w}]：{cnt[w]} → {cnt[w] - 1}")
            cnt[w] = cnt[w] - 1
            if cnt[w] == 0:
                queue.append(w)
        out([v, "，".join(changes), show(queue)])
    return result


assert order() == [1, 3, 4, 2, 5, 6]
