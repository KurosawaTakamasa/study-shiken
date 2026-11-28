# alg-0183：空き領域リストの割当て（最初に見つかった空き）。空欄 a・b に各選択肢を入れて実行する。
from pseudo import report

class Block:
    def __init__(self, start, size, nxt=None):
        self.start, self.size, self.next = start, size, nxt

class G:
    freeHead = None

def build(pairs):
    head = None
    for s, z in reversed(pairs):
        head = Block(s, z, head)
    G.freeHead = head

def to_list():
    out, cur = [], G.freeHead
    while cur is not None:
        out.append((cur.start, cur.size)); cur = cur.next
    return out

def allocate(n, a, b):
    prev = None; cur = G.freeHead
    while cur is not None:
        if cur.size >= n:
            pos = cur.start
            if cur.size == n:
                if prev is None:
                    a(cur)
                else:
                    prev.next = cur.next
            else:
                b(cur, n)
                cur.size = cur.size - n
            return pos
        prev = cur; cur = cur.next
    return -1

def a1(cur): G.freeHead = cur
def a2(cur): G.freeHead = cur.next
def a3(cur): G.freeHead = None
def b1(cur, n): cur.start = cur.start + n
def b2(cur, n): cur.start = n

INIT = [(10, 30), (50, 20), (100, 40), (160, 10)]
OPTIONS = {
    "ア": (a1, b1, [(30, 10), (65, 5), (160, 10)]),
    "イ": (a2, b2, [(15, 5), (160, 10)]),
    "ウ": (a2, b1, [(65, 5), (160, 10)]),
    "エ": (a2, b1, [(25, 15)]),
    "オ": (a2, b1, [(50, 5), (160, 10)]),
    "カ": (a3, b1, []),
}
# 境界の確認用：先頭がちょうどの大きさで外れる・見つからず −1・中の要素を外す
# （開始位置を 0 以外にして、「前から n の分」を正しく残すかも確かめる）
EXTRA = [([(5, 5), (20, 5)], [5, 5, 1], ([5, 20, -1], [])),
         ([(3, 3), (10, 8)], [8, 2], ([10, 3], [(5, 1)])),
         ([(7, 10)], [4, 6], ([7, 11], []))]
# 問題文の説明どおりなら、割り当てた位置は 10（(10,30)の前から20）→ 30（残り(30,10)をちょうど）
# → 100（(100,40)をちょうど）→ 50（(50,20)の前から15）になるはず。割り当てた領域が重ならないことの確認
EXPECTED_RETS = [10, 30, 100, 50]
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    build(INIT)
    rets = [allocate(n, a, b) for n in (20, 10, 40, 15)]
    lst = to_list()
    extra_ok = True
    for init, reqs, (exp_rets, exp_lst) in EXTRA:
        build(init)
        r = [allocate(n, a, b) for n in reqs]
        extra_ok &= (r == exp_rets and to_list() == exp_lst)
    ok = extra_ok and rets == EXPECTED_RETS and lst == c
    notes[m] = f"戻り値 {rets}、最後のリスト {lst}、c の選択肢 {c}、境界の確認 {'正' if extra_ok else '誤'}"
    if ok:
        correct.append(m)
report(correct, notes)
