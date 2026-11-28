# alg-0217：定員とキャンセル待ちの催し。プログラム1・2をそのまま再現し，空欄 a の候補ごとに出力を調べる。
from pseudo import Array, report

class Member:
    def __init__(self, n):
        self.no = n
        self.state = "なし"

class Event:
    def __init__(self, c, cond):
        self.cap = c
        self.joined = Array([])
        self.waiting = Array([])
        self.cond = cond  # 空欄 a の条件（wasJoined, self）→ bool
        self.violations = []

    def apply(self, m):
        if m.state == "なし":
            if self.joined.length < self.cap:
                self.joined.append(m); m.state = "参加"
            else:
                self.waiting.append(m); m.state = "待ち"

    def removeFrom(self, arr, m):
        # 同じインスタンスを取り除き，後ろを前に詰める（Array の中身を作り直す）
        items = [e for e in arr if e is not m]
        while arr.length > 0:
            arr.remove_last()
        for e in items:
            arr.append(e)

    def cancel(self, m):
        wasJoined = False
        before = self.joined.length
        if m.state == "参加":
            wasJoined = True; self.removeFrom(self.joined, m)
        elif m.state == "待ち":
            self.removeFrom(self.waiting, m)
        m.state = "なし"
        if self.cond(wasJoined, self):
            w = self.waiting[1]          # 空なら PseudoIndexError
            self.removeFrom(self.waiting, w)
            self.joined.append(w); w.state = "参加"
        # 問題文の決まり：キャンセル待ちの会員の取消しでは繰上げをしない／参加者は定員を超えない
        if not wasJoined and self.joined.length != before:
            self.violations.append(f"待ちまたは無関係の取消しで繰上げが起きた（joined {before}→{self.joined.length}人）")
        if self.joined.length > self.cap:
            self.violations.append(f"参加者が定員{self.cap}を超えた（{self.joined.length}人）")

def main(cond):
    ev = Event(2, cond)
    x, y, z, u, v = (Member(i) for i in range(1, 6))
    s = y                                 # s と y は同じインスタンス
    for m in (x, y, z, s, u, v):
        ev.apply(m)
    ev.cancel(u)
    ev.cancel(s)
    ev.apply(y)
    return ([e.no for e in ev.joined], [e.no for e in ev.waiting], s.state), ev.violations

A1 = lambda wj, ev: wj == True and ev.waiting.length > 0
A2 = lambda wj, ev: ev.waiting.length > 0
OPTIONS = {
    "ア": (A1, [1, 3], [5, 2], "待ち"),
    "イ": (A1, [1, 3], [5, 2], "なし"),
    "ウ": (A1, [1, 2], [3, 5], "なし"),
    "エ": (A1, [1, 5], [3, 2], "待ち"),
    "オ": (A2, [1, 3, 5], [2], "待ち"),
}
correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    try:
        got, vio = main(a)
        ok = got == (b, c, d) and not vio
        notes[mark] = f"実行結果 joined={got[0]} waiting={got[1]} s.state={got[2]}，選択肢 b={b} c={c} d={d}，問題文の決まりに反する動き：{vio or 'なし'}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
# 補足：a=オ（waiting>0 だけ）だと，待ちの u の取消しでも繰上げが起き，参加者が定員2を超える（実行結果に表れる）
report(correct, notes)
