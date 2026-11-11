"""
alg-0083（二つの整列済み配列の共通要素）のトレース表を作るプログラム。
関数 countCommon の空欄に正解（イ：a は a[i] < b[j]，b は j ← j + 1）を入れて，
問題文の例 a ＝ {1, 3, 5, 8}，b ＝ {2, 3, 8, 9} で動かし，
while の繰返しの1回ごと（と終了時）に，i・j・a[i]・b[j]・処理・処理後の cnt を，トレース表の1行として JSON の配列で出力します。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def count_common(a, b):
    i, j, cnt = 1, 1, 0
    while i <= a.length and j <= b.length:
        ai, bj, i0, j0 = a[i], b[j], i, j
        if ai == bj:
            cnt += 1
            i += 1
            j += 1
            act = "一致 → cnt を増やし，i と j を進める"
        elif ai < bj:  # 空欄 a：a[i] < b[j]
            i += 1
            act = f"{ai} < {bj} → i を進める"
        else:
            j += 1  # 空欄 b：j ← j + 1
            act = f"{ai} > {bj} → j を進める"
        emit([i0, j0, ai, bj, act, cnt])
    emit([i, j, "－", "－", "終了", cnt])
    return cnt


assert count_common(Array([1, 3, 5, 8]), Array([2, 3, 8, 9])) == 2
