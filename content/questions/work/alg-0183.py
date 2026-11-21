"""
alg-0183（空き領域を単方向リストで管理する割当て：最初に見つかった空きを分割する）のトレース表を作るプログラム。
空欄 a に正解（freeHead ← cur.next），空欄 b に正解（cur.start ← cur.start + n）を入れて，
空き領域のリスト (10, 30) → (50, 20) → (100, 40) → (160, 10) に対して
allocate(20)，allocate(10)，allocate(40)，allocate(15) を順に呼び出し，
呼出しのたびに，選んだ空き領域・行った処理・戻り値・呼出し後のリストを，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Block:
    def __init__(self, start, size):
        self.start = start
        self.size = size
        self.next = None


A_OK = "freeHead ← cur.next"
A_SAME = "freeHead ← cur"
A_NONE = "freeHead ← 未定義の値"
B_OK = "cur.start ← cur.start + n"
B_N = "cur.start ← n"
B_SKIP = "(start を進めない)"  # 解答群にはない。オの c がどの誤りから来るかの確かめ用


class Memory:
    """大域の変数 freeHead と関数 allocate をまとめたもの"""

    def __init__(self, areas, a=A_OK, b=B_OK):
        self.free_head = None
        for start, size in reversed(areas):
            e = Block(start, size)
            e.next = self.free_head
            self.free_head = e
        self.a, self.b = a, b
        self.note = ""

    def allocate(self, n):
        prev = None
        cur = self.free_head
        while cur is not None:
            if cur.size >= n:
                pos = cur.start
                chosen = f"({cur.start}, {cur.size})"
                if cur.size == n:
                    if prev is None:
                        if self.a == A_OK:
                            self.free_head = cur.next
                        elif self.a == A_SAME:
                            self.free_head = cur
                        else:
                            self.free_head = None
                        self.note = chosen + " を外す（先頭）"
                    else:
                        prev.next = cur.next
                        self.note = chosen + " を外す（先頭以外）"
                else:
                    if self.b == B_OK:
                        cur.start = cur.start + n
                    elif self.b == B_N:
                        cur.start = n
                    cur.size = cur.size - n
                    self.note = chosen + f" を分割して ({cur.start}, {cur.size}) を残す"
                return pos
            prev = cur
            cur = cur.next
        self.note = "空きがない"
        return -1

    def show(self):
        out = []
        e = self.free_head
        while e is not None:
            out.append(f"({e.start}, {e.size})")
            e = e.next
        return " → ".join(out) if out else "要素がない"


AREAS = [(10, 30), (50, 20), (100, 40), (160, 10)]
REQUESTS = [20, 10, 40, 15]


def run(a=A_OK, b=B_OK, trace=False):
    m = Memory(AREAS, a, b)
    rets = []
    for n in REQUESTS:
        r = m.allocate(n)
        rets.append(r)
        if trace:
            emit([f"allocate({n})", m.note, r, m.show()])
    return m.show(), rets


def best_fit():
    """確かめ用：要求以上で最も小さい空きを選ぶ方式（エの c が来る取り違え）"""
    areas = [list(x) for x in AREAS]
    for n in REQUESTS:
        cand = [x for x in areas if x[1] >= n]
        x = min(cand, key=lambda t: t[1])
        if x[1] == n:
            areas.remove(x)
        else:
            x[0] += n
            x[1] -= n
    return " → ".join(f"({s}, {z})" for s, z in areas)


def model():
    """確かめ用：リストを Python の list で持つ，素直な「最初に見つかった空き」の割当て"""
    areas = [list(x) for x in AREAS]
    rets = []
    for n in REQUESTS:
        for x in areas:
            if x[1] >= n:
                rets.append(x[0])
                if x[1] == n:
                    areas.remove(x)
                else:
                    x[0] += n
                    x[1] -= n
                break
        else:
            rets.append(-1)
    return " → ".join(f"({s}, {z})" for s, z in areas), rets


CORRECT, RETS = run(trace=True)
assert (CORRECT, RETS) == model()
assert CORRECT == "(65, 5) → (160, 10)" and RETS == [10, 30, 100, 50]

CHOICES = {
    "ア": (A_SAME, B_OK, "(30, 10) → (65, 5) → (160, 10)"),
    "イ": (A_OK, B_N, "(15, 5) → (160, 10)"),
    "ウ": (A_OK, B_OK, "(65, 5) → (160, 10)"),
    "エ": (A_OK, B_OK, "(25, 15)"),
    "オ": (A_OK, B_OK, "(50, 5) → (160, 10)"),
    "カ": (A_NONE, B_OK, "要素がない"),
}
# 誤りの選択肢の内容が，どの誤りから来るかを確かめる
assert run(a=A_SAME)[0] == CHOICES["ア"][2]
assert run(b=B_N)[0] == CHOICES["イ"][2]
assert best_fit() == CHOICES["エ"][2]
assert run(b=B_SKIP)[0] == CHOICES["オ"][2]
assert run(a=A_NONE)[0] == CHOICES["カ"][2]

ok = [k for k, (a, b, c) in CHOICES.items() if run(a, b) == model() and c == CORRECT]
assert ok == ["ウ"], ok
for k, (a, b, c) in CHOICES.items():
    if (a, b) != (A_OK, B_OK):
        assert run(a, b) != model(), k
