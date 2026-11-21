"""
alg-0242（共同で編集する文書：版の番号を比べて，他の人の更新を上書きしないようにする保存）のトレース表を作るプログラム。
手続 main の操作を1つ行うたびに，文書 d の text・ver と，編集者 p，q の draft・base・fails の値を，トレース表の1行として出力します。
あわせて，解答群のうち正解（ウ）だけが問題文どおりの動きの出力と一致し，
誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Doc:
    """mode：
    "check"     … 問題文どおり（ver が等しいときだけ保存して ver を1増やす）
    "always"    … ver を比べずに常に保存する（後から保存した方が常に勝つ）
    "bump"      … 失敗したときも ver を1増やす（失敗しても版が進むと誤解）
    """

    def __init__(self, t, mode="check"):
        self.text = t
        self.ver = 0
        self.mode = mode

    def save(self, t, v):
        if self.mode != "always" and v != self.ver:
            if self.mode == "bump":
                self.ver += 1
            return False
        self.text = t
        self.ver += 1
        return True


class Editor:
    """resync：失敗したときに base を今の ver に合わせてしまう（読み直さずに再び保存しても成功する）と誤解した場合"""

    def __init__(self, doc, resync=False):
        self.doc = doc
        self.draft = ""
        self.base = 0
        self.fails = 0
        self.resync = resync

    def load(self):
        self.draft = self.doc.text
        self.base = self.doc.ver

    def append(self, s):
        self.draft = self.draft + s

    def commit(self):
        if self.doc.save(self.draft, self.base):
            return True
        self.fails += 1
        if self.resync:
            self.base = self.doc.ver
        return False


OPS = [
    ("p", "load", None), ("q", "load", None),
    ("p", "append", "1"), ("q", "append", "2"),
    ("p", "commit", None), ("q", "commit", None),
    ("q", "load", None), ("q", "append", "2"),
    ("p", "load", None), ("p", "append", "3"),
    ("q", "commit", None), ("p", "commit", None), ("p", "commit", None),
    ("p", "load", None), ("p", "append", "3"), ("p", "commit", None),
]


def main(trace=False, mode="check", resync=False):
    d = Doc("S", mode)
    ed = {"p": Editor(d, resync), "q": Editor(d, resync)}
    for who, op, arg in OPS:
        e = ed[who]
        if op == "load":
            e.load()
            label = f"{who}.load()"
        elif op == "append":
            e.append(arg)
            label = f'{who}.append("{arg}")'
        else:
            r = e.commit()
            label = f"{who}.commit() → {'true' if r else 'false'}"
        if trace:
            p, q = ed["p"], ed["q"]
            emit([label, d.text, d.ver, p.draft, p.base, p.fails, q.draft, q.base, q.fails])
    return (d.text, d.ver, ed["p"].fails + ed["q"].fails)


CORRECT = main(trace=True)
assert CORRECT == ("S123", 3, 3)

CHOICES = {
    "ア": ("S133", 4, 2),
    "イ": ("S123", 3, 2),
    "ウ": ("S123", 3, 3),
    "エ": ("S123", 6, 3),
    "オ": ("S233", 6, 0),
}
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ウ"]
assert len(set(CHOICES.values())) == len(CHOICES)
# 誤りの選択肢の出どころ（choiceNotes の根拠）
assert main(resync=True) == CHOICES["ア"]      # 読み直さずに再び保存しても成功すると考えた
assert main(mode="bump") == CHOICES["エ"]      # 失敗しても ver が進むと考えた
assert main(mode="always") == CHOICES["オ"]    # 後から保存した方が常に勝つと考えた
# イ は，p の2回目の commit（読み直さずに保存）を失敗に数え忘れた場合（3 − 1 ＝ 2）
