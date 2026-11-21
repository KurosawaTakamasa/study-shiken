"""
alg-0203（先頭より優先度の高い文書が後ろにあれば末尾に回す印刷待ちのキュー）のトレース表を作るプログラム。
空欄 a に正解（pri[queue[i]] > pri[doc]）を入れて printOrder({2, 5, 3, 5, 2, 3}, 6) を動かし，
キューの先頭を1件取り出すたびに，doc・higher・count・取り出した後の処理が済んだ queue を
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが正しい動きと一致することを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


COND = {
    "pri[queue[i]] > pri[doc]": lambda pri, queue, i, doc: pri[queue[i]] > pri[doc],
    "pri[queue[i]] ≧ pri[doc]": lambda pri, queue, i, doc: pri[queue[i]] >= pri[doc],
    "pri[i] > pri[doc]": lambda pri, queue, i, doc: pri[i] > pri[doc],
}
LIMIT = 500  # 繰返しがこの回数を超えたら「終わらない」とみなす


def print_order(pri, target, cond, trace=False):
    queue = Array([])
    count = 0
    for i in range(1, pri.length + 1):
        queue.append(i)
    loops = 0
    while queue.length > 0:
        loops += 1
        if loops > LIMIT:
            return "終わらない"
        doc = queue[1]
        queue.remove_first()
        higher = False
        for i in range(1, queue.length + 1):
            if COND[cond](pri, queue, i, doc):
                higher = True
        if higher:
            queue.append(doc)
        else:
            count += 1
        if trace:
            emit([doc, str(higher).lower(), "末尾に回す" if higher else f"{count} 番目に印刷", repr(queue)])
        if not higher and doc == target:
            return count
    return 0


def reference(pri_list, target):
    """確かめ用の別の方法：Python の list で同じ規則をそのまま書いたもの"""
    q = list(range(1, len(pri_list) + 1))
    n = 0
    while q:
        doc = q.pop(0)
        if any(pri_list[x - 1] > pri_list[doc - 1] for x in q):
            q.append(doc)
        else:
            n += 1
            if doc == target:
                return n
    return 0


PRI = [2, 5, 3, 5, 2, 3]
TARGET = 6
CORRECT = print_order(Array(PRI), TARGET, "pri[queue[i]] > pri[doc]", trace=True)
assert CORRECT == reference(PRI, TARGET) == 3

# 誤りの選択肢の値が，どの誤解から来るか
# 優先度の高い順に並べ替えたとき（同じ優先度は受け付けた順）の番号
stable = sorted(range(1, len(PRI) + 1), key=lambda x: -PRI[x - 1])
assert stable.index(TARGET) + 1 == 4
# 等しい優先度でも回すと，同じ優先度の文書どうしが譲り合って終わらない
assert print_order(Array(PRI), TARGET, "pri[queue[i]] ≧ pri[doc]") == "終わらない"


def run(cond):
    try:
        return print_order(Array(PRI), TARGET, cond)
    except PseudoIndexError:
        return "エラー"


WRONG_INDEX = run("pri[i] > pri[doc]")

CHOICES = {
    "ア": ("pri[i] > pri[doc]", 3),
    "イ": ("pri[queue[i]] ≧ pri[doc]", 3),
    "ウ": ("pri[queue[i]] > pri[doc]", 3),
    "エ": ("pri[queue[i]] > pri[doc]", 4),
    "オ": ("pri[queue[i]] > pri[doc]", 6),
}
assert WRONG_INDEX != 3, WRONG_INDEX


def ok(cond, b):
    # a の条件が，いろいろな入力で「正しい規則」と同じ結果になり，b がこの問題の戻り値と一致する
    for n in range(1, 6):
        for p in itertools.product([1, 2, 3], repeat=n):
            for t in range(1, n + 1):
                try:
                    if print_order(Array(p), t, cond) != reference(list(p), t):
                        return False
                except PseudoIndexError:
                    return False
    return b == CORRECT


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ウ"]
