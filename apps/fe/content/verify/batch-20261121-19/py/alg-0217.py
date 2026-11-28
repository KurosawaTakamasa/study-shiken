# alg-0217：定員とキャンセル待ちのある催し。空欄 a の候補を当てはめて main を実行し、
# 出力（joined の no、waiting の no、s.state）が解答群の b・c・d と一致する行を選ぶ。
from pseudo import Array, report

class Member:
    def __init__(self, n):
        self.no = n
        self.state = "なし"

class Event:
    def __init__(self, c, cond_a):
        self.cap = c
        self.joined = Array([])
        self.waiting = Array([])
        self.cond_a = cond_a  # 空欄 a の条件（wasJoined, self を受け取る）

    def apply(self, m):
        if m.state == "なし":
            if self.joined.length < self.cap:
                self.joined.append(m); m.state = "参加"
            else:
                self.waiting.append(m); m.state = "待ち"

    def removeFrom(self, arr, m):
        # 同じインスタンスを取り除き、後ろを前に詰める（arr そのものを変更）
        vals = [e for e in arr.to_list() if e is not m]
        while arr.length > 0:
            arr.remove_last()
        for e in vals:
            arr.append(e)

    def cancel(self, m):
        wasJoined = False
        if m.state == "参加":
            wasJoined = True; self.removeFrom(self.joined, m)
        elif m.state == "待ち":
            self.removeFrom(self.waiting, m)
        m.state = "なし"
        if self.cond_a(wasJoined, self):
            w = self.waiting[1]
            self.removeFrom(self.waiting, w)
            self.joined.append(w)
            w.state = "参加"

def main(cond_a):
    ev = Event(2, cond_a)
    x, y, z, u, v = (Member(i) for i in range(1, 6))
    s = y
    for m in (x, y, z, s, u, v):
        ev.apply(m)
    ev.cancel(u); ev.cancel(s); ev.apply(y)
    j = [ev.joined[i].no for i in range(1, ev.joined.length + 1)]
    w = [ev.waiting[i].no for i in range(1, ev.waiting.length + 1)]
    return j, w, s.state

A1 = lambda wj, ev: wj and ev.waiting.length > 0
A2 = lambda wj, ev: ev.waiting.length > 0
OPTIONS = {
    "ア": (A1, [1, 3], [5, 2], "待ち"),
    "イ": (A1, [1, 3], [5, 2], "なし"),
    "ウ": (A1, [1, 2], [3, 5], "なし"),
    "エ": (A1, [1, 5], [3, 2], "待ち"),
    "オ": (A2, [1, 3, 5], [2], "待ち"),
}

# 境界の確認：空欄 a の候補2つで、待ちの会員が取り消したときに繰上げが起きるか
def boundary(cond_a):
    ev = Event(1, cond_a)
    p, q, r = Member(1), Member(2), Member(3)
    ev.apply(p); ev.apply(q); ev.apply(r)
    ev.cancel(q)   # 待ちの会員の取消し：繰上げしてはいけない
    return [ev.joined[i].no for i in range(1, ev.joined.length + 1)]
print("境界 A1:", boundary(A1), " A2:", boundary(A2))

correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    try:
        got = main(a)
        ok = got == (b, c, d) and boundary(a) == [1]
        notes[mark] = f"出力 joined={got[0]} waiting={got[1]} state={got[2]}／期待 {b},{c},{d}／待ちの取消し後 joined={boundary(a)}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
