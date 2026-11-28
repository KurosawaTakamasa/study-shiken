# alg-0242：Doc・Editor を書き直し、main を実行して d.text, d.ver, fails の合計を求める
from pseudo import report

class Doc:
    def __init__(self, t):
        self.text = t; self.ver = 0
    def save(self, t, v):
        if v != self.ver:
            return False
        self.text = t; self.ver += 1
        return True

class Editor:
    def __init__(self, d):
        self.doc = d; self.draft = ""; self.base = 0; self.fails = 0
    def load(self):
        self.draft = self.doc.text; self.base = self.doc.ver
    def append(self, s):
        self.draft = self.draft + s
    def commit(self):
        if self.doc.save(self.draft, self.base):
            return True
        self.fails += 1
        return False

def main():
    d = Doc("S"); p = Editor(d); q = Editor(d)
    p.load(); q.load(); p.append("1"); q.append("2")
    p.commit(); q.commit()
    q.load(); q.append("2"); p.load(); p.append("3")
    q.commit(); p.commit(); p.commit()
    p.load(); p.append("3"); p.commit()
    return (d.text, d.ver, p.fails + q.fails)

got = main()
OPTIONS = {"ア": ("S133", 4, 2), "イ": ("S123", 3, 2), "ウ": ("S123", 3, 3),
           "エ": ("S123", 6, 3), "オ": ("S233", 6, 0)}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"選択肢 {exp}、実行結果 {got}：" + ("一致" if ok else "不一致")
    if ok: correct.append(mark)
report(correct, notes)
