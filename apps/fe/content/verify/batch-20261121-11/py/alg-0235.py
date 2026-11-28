"""
alg-0235 の検証：二人の手札をキューで表したカードゲーム。
キューは pseudo.py の Array（要素番号1から）で表し、
enqueue は「末尾に追加する」(append)、dequeue は「先頭の要素を削除する」(remove_first) にあたる。
空欄 a（add に渡す引数の順）・b（elseif の条件）に各選択肢を入れて play を実行し、
c（戻り値）と d（終了後の q の並び）が選択肢の記述と一致するかを確かめる。
"""
from pseudo import Array, report


class Queue:
    """問題文の表のクラス Queue。中身は Array（番号1から）にして、範囲外の取り出しをエラーにする"""

    def __init__(self, values=()):
        self.data = Array(values)

    def enqueue(self, v):
        self.data.append(v)

    def dequeue(self):
        return self.data.remove_first()

    def size(self):
        return self.data.length


def add(w, x, y):
    w.enqueue(x)
    w.enqueue(y)


def play(p, q, limit, a, b):
    n = 0
    while p.size() > 0 and q.size() > 0 and n < limit:
        cp = p.dequeue()
        cq = q.dequeue()
        n = n + 1
        if cp > cq:
            add(p, cp, cq)
        elif b(cp, cq):
            add(q, *a(cp, cq))
    return n


# 規則(1)〜(4)をそのまま Python で書いた「お手本」（空欄に頼らない）
def reference(p_cards, q_cards, limit):
    p, q, n = list(p_cards), list(q_cards), 0
    while p and q and n < limit:
        cp, cq = p.pop(0), q.pop(0)
        n += 1
        if cp > cq:
            p += [cp, cq]          # 勝った側のカード、負けた側のカードの順
        elif cq > cp:
            q += [cq, cp]
        # 同じなら捨てる
    return n, p, q


A = {"cp, cq": lambda cp, cq: (cp, cq), "cq, cp": lambda cp, cq: (cq, cp)}
B = {"cp < cq": lambda cp, cq: cp < cq, "cp ≦ cq": lambda cp, cq: cp <= cq}

OPTIONS = {
    "ア": ("cp, cq", "cp < cq", 10, [2, 4, 3, 6, 4, 7]),
    "イ": ("cq, cp", "cp ≦ cq", 8, [7, 1, 3, 2, 6, 5, 4, 4]),
    "ウ": ("cq, cp", "cp < cq", 8, [7, 1, 3, 2, 6, 5]),
    "エ": ("cq, cp", "cp < cq", 9, [1, 3, 2, 6, 5, 4, 7, 4]),
    "オ": ("cq, cp", "cp < cq", 8, [6, 1, 4, 3, 2, 4, 5, 7]),
}

P0, Q0 = [5, 3, 4, 1], [2, 4, 6, 7]
# a・b の正しさを確かめる追加の入力（同じ数字がある・limit で止まる・片方が空など）
EXTRA = [
    ([5, 3, 4, 1], [2, 4, 6, 7], 10),
    ([3, 3, 9], [3, 5, 1], 10),     # 同じ数字（3 と 3）を含む
    ([1, 2], [2, 1], 3),            # limit で止まる
    ([4], [4], 10),                 # 引き分けで両方空になる
    ([], [1, 2], 5),                # 最初から P が空
    ([2, 8, 1], [7, 3, 5], 4),
]

ref = reference(P0, Q0, 10)
print("お手本の結果：", ref)

correct, notes = [], {}
for mark, (a_key, b_key, c, d) in OPTIONS.items():
    try:
        p, q = Queue(P0), Queue(Q0)
        got_n = play(p, q, 10, A[a_key], B[b_key])
        got_q = q.data.to_list()
        # 空欄 a・b がどの入力でも規則どおりに動くか（お手本と比べる）
        rule_ok = True
        for pc, qc, lim in EXTRA:
            pp, qq = Queue(pc), Queue(qc)
            nn = play(pp, qq, lim, A[a_key], B[b_key])
            if (nn, pp.data.to_list(), qq.data.to_list()) != reference(pc, qc, lim):
                rule_ok = False
                bad = (pc, qc, lim, (nn, pp.data.to_list(), qq.data.to_list()), reference(pc, qc, lim))
                break
        ok = rule_ok and got_n == c and got_q == d
        memo = f"a={a_key}, b={b_key}：実行結果 n={got_n}, q={got_q}（選択肢は c={c}, d={d}）"
        if not rule_ok:
            memo += f"。規則と違う動き：入力 {bad[0]}, {bad[1]}, limit={bad[2]} で {bad[3]}、規則どおりなら {bad[4]}"
        notes[mark] = memo
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, ok, notes[mark])

report(correct, notes)
