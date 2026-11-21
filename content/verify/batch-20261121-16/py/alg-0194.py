# alg-0194：部署と社員の関連の付け替え。move の空欄 a・b に各選択肢を入れて実行し，
# (1) 図の説明（仕様）どおりの状態になるか（同じ部署への異動を含む），(2) main の出力が c と一致するか，を調べる。
from pseudo import Array, report

class Dept:
    def __init__(self):
        self.members = Array.of_length(10)
        self.count = 0

class Staff:
    def __init__(self, n):
        self.id, self.dept = n, None

def enter(s, d):
    d.count = d.count + 1
    d.members[d.count] = s
    s.dept = d

def detach(x, s):
    k = 0
    for i in range(1, x.count + 1):
        if x.members[i] is s:
            k = i
    if k > 0:
        for i in range(k, x.count - 1 + 1):
            x.members[i] = x.members[i + 1]
        x.count = x.count - 1

STEPS = {
    "detach(s.dept, s)": lambda s, d: detach(s.dept, s),
    "detach(d, s)": lambda s, d: detach(d, s),
    "enter(s, d)": lambda s, d: enter(s, d),
}

def make_move(a, b):
    def move(s, d):
        STEPS[a](s, d)
        STEPS[b](s, d)
    return move

def ids(d):
    return [d.members[i].id for i in range(1, d.count + 1)]

def run(move, ops, enters):
    """enters で初期配置，ops で move を順に実行。各 move の後に仕様のモデル（Python の list）と比べる"""
    depts = {name: Dept() for name in ("d1", "d2", "d3")}
    staff = {n: Staff(n) for n in range(1, 6)}
    model = {name: [] for name in depts}
    for n, dn in enters:
        enter(staff[n], depts[dn]); model[dn].append(n)
    spec_ok = True
    for n, dn in ops:
        move(staff[n], depts[dn])
        for k in model:                      # 仕様：今の部署から外して詰め，d の末尾に加える
            if n in model[k]:
                model[k].remove(n)
        model[dn].append(n)
        state = {k: ids(v) for k, v in depts.items()}
        if state != model or staff[n].dept is not depts[dn]:
            spec_ok = False
    return spec_ok, {k: ids(v) for k, v in depts.items()}

ENTERS = [(1, "d1"), (2, "d1"), (3, "d1"), (4, "d2"), (5, "d2")]
MAIN_OPS = [(1, "d2"), (4, "d3"), (5, "d2"), (2, "d3"), (4, "d1")]
EXTRA_OPS = [(3, "d1"), (3, "d1"), (1, "d3"), (5, "d1"), (2, "d2")]   # 同じ部署への異動を含む境界の例

def parse(c):
    out = {}
    for part in c.split("　"):
        k, v = part.split("：")
        out[k] = [] if v == "なし" else [int(x) for x in v.split("，")]
    return out

OPTIONS = {
    "ア": ("detach(s.dept, s)", "enter(s, d)", "d1：3，4　d2：1，5　d3：2"),
    "イ": ("detach(s.dept, s)", "enter(s, d)", "d1：3，4　d2：5，1　d3：2"),
    "ウ": ("detach(s.dept, s)", "enter(s, d)", "d1：1，2，3，4　d2：4，1，5　d3：4，2"),
    "エ": ("detach(d, s)", "enter(s, d)", "d1：3，4　d2：1，5　d3：2"),
    "オ": ("enter(s, d)", "detach(s.dept, s)", "d1：3，4　d2：1，5　d3：2"),
    "カ": ("enter(s, d)", "detach(s.dept, s)", "d1：1，2，3　d2：4，5　d3：なし"),
}
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    try:
        mv = make_move(a, b)
        ok1, out = run(mv, MAIN_OPS, ENTERS)
        ok2, _ = run(mv, EXTRA_OPS, ENTERS)
        ok = ok1 and ok2 and out == parse(c)
        notes[m] = f"a={a}, b={b}：仕様どおり(main)={ok1}, 仕様どおり(境界)={ok2}, 出力 {out}, c={parse(c)}"
    except Exception as e:
        ok, notes[m] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(m)
report(correct, notes)
