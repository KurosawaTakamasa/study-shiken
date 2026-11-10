"""
alg-0004：リングバッファによるキュー
  enqueue の空欄 a（tail の進め方）と、test の α で出力される値 b の組合せを選ぶ問題。
確かめ方：
  空欄 a の3通りの式で、大域変数を初期化してから test を実行し、α の出力を得る。
  各選択肢は「a の式」と「b の値」の組なので、a で実行した α の出力が b と一致し、
  かつ実行時エラーにならないものを正しいとする。
  さらに、満杯（5個格納）・空での dequeue などの境界の動きも確かめる。
"""
from pseudo import Array, mod, report


class Queue:
    """大域の queue・head・tail・count をまとめたもの。tail_next は空欄 a の式"""

    def __init__(self, tail_next):
        self.queue = Array.of_length(5)   # 大域: 整数型の配列: queue ← {5個の 未定義の値}
        self.head = 1                     # 大域: 整数型: head ← 1
        self.tail = 1                     # 大域: 整数型: tail ← 1
        self.count = 0                    # 大域: 整数型: count ← 0
        self.tail_next = tail_next

    def enqueue(self, value):
        if self.count == self.queue.length:          # if (count が queueの要素数 と等しい)
            return False                             #   return false
        self.queue[self.tail] = value                # queue[tail] ← value
        self.tail = self.tail_next(self.tail, self.queue.length)  # tail ← a
        self.count = self.count + 1                  # count ← count + 1
        return True                                  # return true

    def dequeue(self):
        value = None                                 # 整数型: value ← 未定義の値
        if self.count > 0:                           # if (count > 0)
            value = self.queue[self.head]            #   value ← queue[head]
            self.head = mod(self.head, self.queue.length) + 1  # head ← (head mod 要素数) + 1
            self.count = self.count - 1              #   count ← count − 1
        return value                                 # return value


def test(q):
    """手続 test。α の行で出力される値を返す"""
    for v in (10, 20, 30, 40):
        q.enqueue(v)
    for _ in range(3):
        q.dequeue()            # 戻り値は使用しない
    for v in (50, 60, 70, 80):
        q.enqueue(v)
    q.dequeue()                # 戻り値は使用しない
    return q.dequeue()         # dequeue() の戻り値を出力する /*** α ***/


def boundary(q):
    """境界の確かめ：満杯まで入れて6個目は false、全部取り出すと入れた順、空なら未定義"""
    r = [q.enqueue(v) for v in (1, 2, 3, 4, 5, 6)]
    out = [q.dequeue() for _ in range(6)]
    # 一周したあとも正しく動くか
    r2 = [q.enqueue(v) for v in (7, 8, 9)]
    out2 = [q.dequeue() for _ in range(3)]
    return r == [True] * 5 + [False] and out == [1, 2, 3, 4, 5, None] and r2 == [True] * 3 and out2 == [7, 8, 9]


A = {
    "tail + 1": lambda t, n: t + 1,
    "(tail mod queueの要素数) + 1": lambda t, n: mod(t, n) + 1,
    "(tail + 1) mod queueの要素数": lambda t, n: mod(t + 1, n),
}
OPTIONS = {
    "ア": ("tail + 1", 40),
    "イ": ("tail + 1", 50),
    "ウ": ("(tail mod queueの要素数) + 1", 40),
    "エ": ("(tail mod queueの要素数) + 1", 50),
    "オ": ("(tail + 1) mod queueの要素数", 40),
    "カ": ("(tail + 1) mod queueの要素数", 50),
}

results = {}
for name, f in A.items():
    try:
        alpha = test(Queue(f))
        try:
            b_ok = boundary(Queue(f))
        except Exception as e:
            b_ok = f"境界の確かめで実行時エラー：{e}"
        results[name] = ("ok", alpha, b_ok)
    except Exception as e:
        results[name] = ("error", str(e), None)
    print(name, results[name])

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    kind, val, b_ok = results[a]
    if kind == "error":
        notes[mark] = f"a={a} で test が実行時エラー：{val}"
        continue
    ok = (val == b) and (b_ok is True)
    notes[mark] = f"a={a} で α の出力は {val}（b={b} と{'一致' if val == b else '不一致'}）、境界の確かめ {b_ok}"
    if ok:
        correct.append(mark)
report(correct, notes)
