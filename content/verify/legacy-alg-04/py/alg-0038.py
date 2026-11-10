"""
alg-0038：二つのスタックで作るキュー（enqueue / dequeue）の空欄を埋める問題
  空欄a：dequeue で inSt から outSt へ値を移す条件
  空欄b：test の最後に出力される moved（移した個数の累計）
確かめ方：
  空欄aに2種類の条件を入れて test を実行し、
  (1) dequeue が 1,2,3,4,5 の順に返すか（問題文の条件）
  (2) そのときの moved の値
  を確かめ、選択肢ア〜エの (a, b) の組と照らし合わせる。
  ほかの入れ方（交互に入れて出す、1個だけ等）でも FIFO になるかを確かめる。
"""
from pseudo import Array, report


def remove_last(arr):
    """「○○の末尾の要素を削除する」。Array には削除がないので、末尾を除いた新しい Array を作る"""
    items = arr.to_list()
    if not items:
        raise IndexError("空の配列の末尾は削除できません")
    return Array(items[:-1])


class Queue:
    def __init__(self, cond):
        self.inSt = Array([])      # 大域: 整数型の配列: inSt ← {}
        self.outSt = Array([])     # 大域: 整数型の配列: outSt ← {}
        self.moved = 0             # 大域: 整数型: moved ← 0
        self.cond = cond           # 空欄a の条件

    def enqueue(self, x):
        self.inSt.append(x)                                   # inStの末尾 に x を追加する

    def dequeue(self):
        if self.cond(self):                                   # if ({{a}})
            while self.inSt.length > 0:                       #   while (inStの要素数 > 0)
                self.outSt.append(self.inSt[self.inSt.length])  #   outStの末尾 に inSt[inStの要素数] を追加する
                self.inSt = remove_last(self.inSt)            #     inStの末尾の要素を削除する
                self.moved = self.moved + 1                   #     moved ← moved + 1
        v = self.outSt[self.outSt.length]                     # v ← outSt[outStの要素数]（空なら PseudoIndexError）
        self.outSt = remove_last(self.outSt)                  # outStの末尾の要素を削除する
        return v                                              # return v


def test(cond):
    q, out = Queue(cond), []
    q.enqueue(1); q.enqueue(2); q.enqueue(3)
    out.append(q.dequeue())
    q.enqueue(4); q.enqueue(5)
    for _ in range(4):
        out.append(q.dequeue())
    return out, q.moved


def extra(cond):
    """境界：1個だけ／交互／まとめて入れてまとめて出す、で FIFO になるか"""
    res = []
    for ops in (["e1", "d"], ["e1", "d", "e2", "d", "e3", "d"], ["e1", "e2", "e3", "d", "d", "d"],
                ["e1", "e2", "d", "e3", "d", "e4", "d", "d"]):
        q, got, exp = Queue(cond), [], []
        for op in ops:
            if op == "d":
                got.append(q.dequeue())
            else:
                q.enqueue(int(op[1:])); exp.append(int(op[1:]))
        res.append(got == exp)
    return all(res)


CONDS = {
    "inStの要素数 が 0 と等しくない": lambda q: q.inSt.length != 0,
    "outStの要素数 が 0 と等しい": lambda q: q.outSt.length == 0,
}
runs = {}
for name, c in CONDS.items():
    try:
        out, mv = test(c)
        fifo = out == [1, 2, 3, 4, 5]
        runs[name] = (fifo and extra(c), out, mv, None)
    except Exception as e:
        runs[name] = (False, None, None, str(e))
    print(name, runs[name])

OPTIONS = {
    "ア": ("inStの要素数 が 0 と等しくない", 5),
    "イ": ("inStの要素数 が 0 と等しくない", 8),
    "ウ": ("outStの要素数 が 0 と等しい", 5),
    "エ": ("outStの要素数 が 0 と等しい", 8),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok_fifo, out, mv, err = runs[a]
    if err:
        notes[mark] = f"a の条件で実行時エラー：{err}"
        continue
    notes[mark] = (f"a: 出力 {out}（{'1〜5の順で境界ケースもFIFO' if ok_fifo else '1,2,3,4,5 の順にならない/FIFO が崩れる'}）, "
                   f"b={b}（実行の moved は {mv}）")
    if ok_fifo and mv == b:
        correct.append(mark)
report(correct, notes)
