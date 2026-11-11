"""
alg-0069（配列で表した単方向リストへの挿入 insertAfter）のトレース表を作るプログラム。
正解のウ（a は nxt[p]，b は k）を入れて，insertAfter(1, "B", 4)，insertAfter(4, "X", 5) の順に動かし，
呼び出しごとの val，nxt，先頭からたどったリストを1行ずつ JSON の配列で出力する。
"""
import json

from pseudo import Array

val = Array(["A", "C", "D", None, None])
nxt = Array([2, 3, 0, None, None])


def insert_after(p, c, k):
    val[k] = c
    nxt[k] = nxt[p]  # a：k の次を p の元の次にする
    nxt[p] = k  # b：p の次を k にする


def show(arr):
    """配列を {A, C, D, －, －} の形にする（未定義の値は －）"""
    return "{" + ", ".join("－" if v is None else str(v) for v in arr) + "}"


def walk():
    """先頭（要素番号1）から nxt をたどったリスト"""
    out, i = [], 1
    while i != 0:
        out.append(val[i])
        i = nxt[i]
    return " → ".join(out)


rows = [["開始", show(val), show(nxt), walk()]]
insert_after(1, "B", 4)
rows.append(['insertAfter(1, "B", 4)', show(val), show(nxt), walk()])
insert_after(4, "X", 5)
rows.append(['insertAfter(4, "X", 5)', show(val), show(nxt), walk()])
assert walk() == "A → B → X → C → D"
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
