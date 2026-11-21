# alg-0242：Doc・Editor を書き写して main を実行し，(d.text, d.ver, p.fails+q.fails) を各選択肢と比べる。
from pseudo import report


class Doc:
    def __init__(self, t):
        self.text, self.ver = t, 0

    def save(self, t, v):
        if v != self.ver:
            return False
        self.text = t
        self.ver += 1
        return True


class Editor:
    def __init__(self, d):
        self.doc, self.draft, self.base, self.fails = d, "", 0, 0

    def load(self):
        self.draft = self.doc.text
        self.base = self.doc.ver

    def append(self, s):
        self.draft += s

    def commit(self):
        if self.doc.save(self.draft, self.base):
            return True
        self.fails += 1
        return False


d = Doc("S"); p = Editor(d); q = Editor(d)
p.load(); q.load()
p.append("1"); q.append("2")
p.commit()          # ver0→1, text S1
q.commit()          # base0≠1 失敗 q.fails=1
q.load(); q.append("2")   # q.draft S12, base1
p.load(); p.append("3")   # p.draft S13, base1
q.commit()          # 成功 S12, ver2
p.commit()          # 失敗 p.fails=1
p.commit()          # 失敗 p.fails=2（load し直していない）
p.load(); p.append("3")   # S123, base2
p.commit()          # 成功 ver3
got = (d.text, d.ver, p.fails + q.fails)

OPTIONS = {"ア": ("S133", 4, 2), "イ": ("S123", 3, 3), "ウ": ("S123", 3, 2),
           "エ": ("S123", 6, 3), "オ": ("S233", 6, 0)}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"期待 {exp}，実行結果 {got}" + ("" if ok else "（不一致）")
    if ok:
        correct.append(mark)
report(correct, notes)
