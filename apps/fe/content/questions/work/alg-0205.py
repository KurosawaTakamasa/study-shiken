"""
alg-0205（選択ソートで同じ得点の記録の順序が入れ替わる：安定でない整列）のトレース表を作るプログラム。
問題文の表の5件の記録（名前 A〜E，得点 70・80・70・60・70）について手続 sortByScore を動かし，
外側の for の繰返しごとに，i・m（最小の得点の位置）・入れ替えた後の名前の並び・得点の並びを，
トレース表の1行として出力します。
あわせて，解答群のうち正解の並びだけがプログラムの出力と一致すること，誤りの選択肢がそれぞれ
「元の順序が保たれる整列」「< を ≦ にした場合」「≦ にして，交換ではなく挿入した場合」の結果であることを
assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


NAMES = ["A", "B", "C", "D", "E"]
SCORES = [70, 80, 70, 60, 70]


def join(arr):
    return "，".join(str(v) for v in arr)


def sort_by_score(names, scores, less_or_equal=False, insert=False, trace=False):
    """
    問題文のプログラム（選択ソート）。
    less_or_equal … 最小の位置を更新する条件を score[j] ≦ score[m] にする（誤りの選択肢の確かめ用）
    insert        … 交換ではなく，最小の記録を i 番目に挿入して間の記録を一つずつ後ろへずらす（同上）
    """
    name = Array(names)
    score = Array(scores)
    n = score.length
    for i in range(1, n):
        m = i
        for j in range(i + 1, n + 1):
            if (score[j] <= score[m]) if less_or_equal else (score[j] < score[m]):
                m = j
        if insert:
            tn, ts = name[m], score[m]
            for k in range(m, i, -1):
                name[k] = name[k - 1]
                score[k] = score[k - 1]
            name[i], score[i] = tn, ts
        else:
            # swapRecord(i, m)：i 番目の記録と m 番目の記録を入れ替える
            name[i], name[m] = name[m], name[i]
            score[i], score[m] = score[m], score[i]
        if trace:
            emit([i, m, join(name), join(score)])
    return join(name)


def stable(names, scores):
    """得点の昇順で，同じ得点なら元の順序を保つ並び（Python の sorted は安定な整列）"""
    order = sorted(range(len(names)), key=lambda k: scores[k])
    return join(names[k] for k in order)


CHOICES = {
    "ア": "D，A，C，E，B",
    "イ": "D，E，A，C，B",
    "ウ": "D，E，C，A，B",
    "エ": "D，C，A，E，B",
}

actual = sort_by_score(NAMES, SCORES, trace=True)
# 正解の一意性：プログラムの出力と一致する選択肢は「エ」だけ
assert [k for k, v in CHOICES.items() if v == actual] == ["エ"]
# 誤りの選択肢の根拠
assert CHOICES["ア"] == stable(NAMES, SCORES)
assert CHOICES["イ"] == sort_by_score(NAMES, SCORES, less_or_equal=True)
assert CHOICES["ウ"] == sort_by_score(NAMES, SCORES, less_or_equal=True, insert=True)
# < のまま挿入にすると，元の順序が保たれる（解説の「ポイント」の根拠）
assert sort_by_score(NAMES, SCORES, insert=True) == stable(NAMES, SCORES)
assert len(set(CHOICES.values())) == 4
