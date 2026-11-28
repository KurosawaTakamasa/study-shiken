# alg-0247：ListElement と findJoin を書き写し，空欄 a・b に各選択肢を入れて実行する。
# 戻り値が「共有する先頭の要素」（同一のオブジェクト）か，moves が c と等しいかを確かめる。
from pseudo import report


class ListElement:
    def __init__(self, name, nxt=None):
        self.name, self.next = name, nxt


def count(p):
    c = 0
    while p is not None:
        c += 1
        p = p.next
    return c


def build(names, tail=None):
    head = tail
    for nm in reversed(names):
        head = ListElement(nm, head)
    return head


def find_join(p, q, a, b):
    lenP, lenQ = count(p), count(q)
    d = a(lenP, lenQ)
    moves = 0
    while d > 0:
        p = p.next; d -= 1; moves += 1
    while d < 0:
        q = q.next; d += 1; moves += 1
    while p is not None and q is not None:
        if b(p, q):
            return p, moves
        p = p.next; q = q.next; moves += 2
    return None, moves


def case_main():
    shared = build(["中央", "港"])
    return build(["山手", "緑町", "本町", "栄"], shared), build(["本町", "宮前"], shared), shared


def case_others():
    out = []
    s = build(["X"]); out.append((build(["A"], s), build(["B", "C", "D"], s), s))   # Q の方が長い
    out.append((build(["A", "B"]), build(["A", "B"]), None))                         # 共有なし（同名）
    s = build(["Z", "Y"]); out.append((s, s, s))                                     # 先頭から共有
    return out


A_QP = lambda lp, lq: lq - lp
A_PQ = lambda lp, lq: lp - lq
A_0 = lambda lp, lq: 0
SAME = lambda p, q: p is q
NAME = lambda p, q: p.name == q.name
OPTIONS = {"ア": (A_QP, SAME, 6), "イ": (A_PQ, NAME, 2), "ウ": (A_PQ, SAME, 6),
           "エ": (A_PQ, SAME, 4), "オ": (A_0, SAME, 8)}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        p, q, join = case_main()
        r, mv = find_join(p, q, a, b)
        main_ok = r is join
        others_ok = all(find_join(p2, q2, a, b)[0] is j2 for p2, q2, j2 in case_others())
        ok = main_ok and others_ok and mv == c
        notes[mark] = (f"例：戻り値 {'中央(共有)' if main_ok else (r.name + '(共有でない)' if r else '未定義')}，"
                       f"moves={mv}，c={c}，ほかの入力 {'正しい' if others_ok else '誤り'}")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
