"""
alg-0028 のトレース表を作るプログラム（作成役の確かめ用）。
関数 height の空欄 a に正解「max(height(n.left), height(n.right)) + 1」を入れて，図1の木の根 A で呼び出し，
呼出しの1回ごとに「何回目か・引数の節（未定義の子は『親の左／右（未定義）』）・戻り値」を
1行の JSON の配列で，呼び出した順に出力する（戻り値は，その呼出しが終わったときに決まる値）。
あわせて，空欄 a と b の4つの選択肢を動かして，戻り値 4・呼出し 15 回になる選択肢が「ア」だけかを確かめる。
"""
import json
from pseudo import report


class Node:
    def __init__(s, name, left=None, right=None):
        s.name, s.left, s.right = name, left, right


# 図1の木（本文の文章で書き足した形）：A(B(D,E), C(-, F(G,-)))
G = Node("G"); F = Node("F", G, None); C = Node("C", None, F)
D = Node("D"); E = Node("E"); B = Node("B", D, E); A = Node("A", B, C)

# --- 正解（ア）でのトレース ---
rows = []


def height(n, label):
    rows.append([str(len(rows) + 1), label, None])
    me = rows[-1]
    if n is None:
        me[2] = "0"
        return 0
    v = max(height(n.left, f"{n.name} の左（未定義）" if n.left is None else n.left.name),
            height(n.right, f"{n.name} の右（未定義）" if n.right is None else n.right.name)) + 1
    me[2] = str(v)
    return v


assert height(A, "A") == 4 and len(rows) == 15
for r in rows:
    print(json.dumps(r, ensure_ascii=False))

# --- 選択肢の確かめ ---
cands = {"ア": ("max", 15), "イ": ("max", 7), "ウ": ("sum", 15), "エ": ("sum", 7)}
ok = []; det = {}
for sym, (kind, cnt) in cands.items():
    calls = [0]

    def h(n):
        calls[0] += 1
        if n is None:
            return 0
        l, r = h(n.left), h(n.right)
        return max(l, r) + 1 if kind == "max" else l + r + 1

    v = h(A); det[sym] = f"戻り値 {v}, 呼出し {calls[0]} 回"
    if v == 4 and calls[0] == cnt:
        ok.append(sym)
report(ok, det)
