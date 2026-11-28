# alg-0247：findJoin の空欄 a・b に各選択肢を入れ、問題の路線で実行し、moves を求める
from pseudo import report

class ListElement:
    def __init__(self, name, nxt=None):
        self.name = name; self.next = nxt

def count(p):
    c = 0
    while p is not None:
        c += 1; p = p.next
    return c

def find_join(p, q, a, b):
    moves = 0
    lenP, lenQ = count(p), count(q)
    d = a(lenP, lenQ)
    while d > 0:
        p = p.next; d -= 1; moves += 1
    while d < 0:
        q = q.next; d += 1; moves += 1
    while p is not None and q is not None:
        if b(p, q):
            return p, moves
        p = p.next; q = q.next; moves += 2
    return None, moves

def build():
    port = ListElement("港"); center = ListElement("中央", port)
    P = ListElement("山手", ListElement("緑町", ListElement("本町", ListElement("栄", center))))
    Q = ListElement("本町", ListElement("宮前", center))
    return P, Q, center

def build_nojoin():
    return ListElement("A", ListElement("B")), ListElement("C")

def build_qlonger():   # Q の方が長いとき
    j = ListElement("J"); return ListElement("x", j), ListElement("y", ListElement("z", ListElement("w", j))), j

A_QP = lambda lp, lq: lq - lp
A_PQ = lambda lp, lq: lp - lq
A_0 = lambda lp, lq: 0
B_SAME = lambda p, q: p is q
B_NAME = lambda p, q: p.name == q.name
OPTIONS = {"ア": (A_QP, B_SAME, 6), "イ": (A_PQ, B_NAME, 2), "ウ": (A_PQ, B_SAME, 4),
           "エ": (A_PQ, B_SAME, 6), "オ": (A_0, B_SAME, 8)}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        P, Q, center = build()
        r, mv = find_join(P, Q, a, b)
        P2, Q2 = build_nojoin(); r2, _ = find_join(P2, Q2, a, b)
        P3, Q3, j3 = build_qlonger(); r3, _ = find_join(P3, Q3, a, b)
        ok = (r is center) and r2 is None and (r3 is j3) and mv == c
        notes[mark] = (f"返した要素 {getattr(r, 'name', None)}（合流点と同じ要素か {r is center}）、moves={mv}、c={c}；"
                       f"共有なし→{r2}、Qが長い例→{r3 is j3}")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー（未定義の参照をたどった）：{e}"
    if ok: correct.append(mark)
report(correct, notes)
