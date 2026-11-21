# alg-0183：空き領域の単方向リストからの割当て（first fit）。空欄 a・b を入れて実行し、
# 問題文の4回の呼出し後のリストが選択肢の c と一致するか、また割当ての戻り値が仕様どおりかを確かめる。
from pseudo import report

class Block:
    def __init__(self, start, size, nxt=None):
        self.start, self.size, self.next = start, size, nxt

G = {"freeHead": None}

def allocate(n, fa, fb):
    prev = None; cur = G["freeHead"]
    while cur is not None:
        if cur.size >= n:
            pos = cur.start
            if cur.size == n:
                if prev is None:
                    fa(cur)
                else:
                    prev.next = cur.next
            else:
                fb(cur, n)
                cur.size = cur.size - n
            return pos
        prev = cur; cur = cur.next
    return -1

def build(pairs):
    head = None
    for s, z in reversed(pairs):
        head = Block(s, z, head)
    G["freeHead"] = head

def dump():
    out = []; p = G["freeHead"]
    while p is not None:
        out.append((p.start, p.size)); p = p.next
    return out

def a1(cur): G["freeHead"] = cur
def a2(cur): G["freeHead"] = cur.next
def a3(cur): G["freeHead"] = None
def b1(cur, n): cur.start = cur.start + n
def b2(cur, n): cur.start = n

INIT = [(10, 30), (50, 20), (100, 40), (160, 10)]
CALLS = [20, 10, 40, 15]
# 手で求めた仕様どおりの結果（first fit、前から n を割り当てる）を別に作って比べる
def spec(pairs, calls):
    L = [list(p) for p in pairs]; rets = []
    for n in calls:
        for k, (s, z) in enumerate(L):
            if z >= n:
                rets.append(s)
                if z == n: L.pop(k)
                else: L[k] = [s + n, z - n]
                break
        else:
            rets.append(-1)
    return [tuple(p) for p in L], rets

EXTRA = [([(0, 5)], [5]), ([(0, 5), (10, 3)], [5, 3, 1]), ([(0, 4), (10, 8)], [6, 2, 1])]
OPTIONS = {
    "ア": (a1, b1, [(30, 10), (65, 5), (160, 10)]),
    "イ": (a2, b2, [(15, 5), (160, 10)]),
    "ウ": (a2, b1, [(65, 5), (160, 10)]),
    "エ": (a2, b1, [(25, 15)]),
    "オ": (a2, b1, [(50, 5), (160, 10)]),
    "カ": (a3, b1, []),
}
correct, notes = [], {}
for mark, (fa, fb, c) in OPTIONS.items():
    try:
        allok = True; results = []
        for pairs, calls in [(INIT, CALLS)] + EXTRA:
            build(pairs)
            rets = [allocate(n, fa, fb) for n in calls]
            got = (dump(), rets)
            exp = spec(pairs, calls)
            results.append(got[0])
            allok = allok and got == exp
        ok = allok and results[0] == c
        notes[mark] = f"問題の呼出し後のリスト {results[0]}（仕様どおりは {spec(INIT, CALLS)[0]}）、選択肢の c={c}、境界の入力も含め仕様どおり={allok} → {'一致' if ok else '不一致'}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
