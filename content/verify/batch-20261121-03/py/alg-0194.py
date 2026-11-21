# alg-0194：部署と社員の相互参照。move の a・b を各選択肢で入れ替えて main を実行する
from pseudo import Array, report


class Dept:
    def __init__(self):
        self.members = Array.of_length(10)
        self.count = 0


class Staff:
    def __init__(self, n):
        self.id = n
        self.dept = None


def enter(s, d):
    d.count += 1
    d.members[d.count] = s
    s.dept = d


def detach(x, s):
    if x is None:
        raise RuntimeError("detach の x が未定義")
    k = 0
    for i in range(1, x.count + 1):
        if x.members[i] is s:
            k = i
    if k > 0:
        for i in range(k, x.count - 1 + 1):
            x.members[i] = x.members[i + 1]
        x.count -= 1


STMT = {
    "detach(d, s)": lambda s, d: detach(d, s),
    "detach(s.dept, s)": lambda s, d: detach(s.dept, s),
    "enter(s, d)": lambda s, d: enter(s, d),
}


def make_move(a, b):
    def move(s, d):
        STMT[a](s, d)
        STMT[b](s, d)
    return move


def ids(d):
    return [d.members[i].id for i in range(1, d.count + 1)]


def run(a, b):
    move = make_move(a, b)
    d1, d2, d3 = Dept(), Dept(), Dept()
    s = {i: Staff(i) for i in range(1, 6)}
    enter(s[1], d1); enter(s[2], d1); enter(s[3], d1)
    enter(s[4], d2); enter(s[5], d2)
    move(s[1], d2); move(s[4], d3); move(s[5], d2); move(s[2], d3); move(s[4], d1)
    # 図の不変条件（各社員はちょうど1回，自分の dept の members にだけ格納される）も確かめる
    inv = True
    for st in s.values():
        n = sum(ids(d).count(st.id) for d in (d1, d2, d3))
        inv = inv and n == 1 and st.id in ids(st.dept)
    return (ids(d1), ids(d2), ids(d3)), inv


def same_dept(a, b):
    """今の部署と同じ部署への move（図で「同じ部署であってもよい」とある）。s1 が末尾に移るはず"""
    move = make_move(a, b)
    d1 = Dept()
    s1, s2 = Staff(1), Staff(2)
    enter(s1, d1); enter(s2, d1)
    move(s1, d1)
    return ids(d1)


def parse(c):
    res = []
    for part in c.split("　"):
        _, v = part.split("：")
        res.append([] if v == "なし" else [int(x) for x in v.split("，")])
    return tuple(res)


OPTIONS = {
    "ア": ("detach(d, s)", "enter(s, d)", "d1：3，4　d2：1，5　d3：2"),
    "イ": ("detach(s.dept, s)", "enter(s, d)", "d1：3，4　d2：1，5　d3：2"),
    "ウ": ("detach(s.dept, s)", "enter(s, d)", "d1：3，4　d2：5，1　d3：2"),
    "エ": ("detach(s.dept, s)", "enter(s, d)", "d1：1，2，3，4　d2：4，1，5　d3：4，2"),
    "オ": ("enter(s, d)", "detach(s.dept, s)", "d1：3，4　d2：1，5　d3：2"),
    "カ": ("enter(s, d)", "detach(s.dept, s)", "d1：1，2，3　d2：4，5　d3：なし"),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        got, inv = run(a, b)
        sd = same_dept(a, b)
        ok = inv and got == parse(c) and sd == [2, 1]
        notes[mark] = f"出力 {got}，不変条件 {'保つ' if inv else '崩れる'}，同じ部署への move 後 {sd}，c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
