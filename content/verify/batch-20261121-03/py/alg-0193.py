# alg-0193：参照の写しを渡す手続 fix を実行し，main の出力を求める
from pseudo import report


class Label:
    def __init__(self, d, w):
        self.dest = d
        self.weight = w


def fix(x, y):
    # 仮引数 x, y には参照の写しが入る（Python の引数渡しと同じ）
    x.weight = x.weight + 2
    y = Label(y.dest + 1, y.weight + 5)   # y は新しいインスタンスを指す（呼出し側の q は変わらない）
    y.weight = y.weight + 1
    x.dest = y.dest
    y = x
    y.weight = y.weight * 2               # x と同じインスタンス（p）を2倍にする


def main():
    p = Label(7, 10)
    q = Label(4, 30)
    fix(p, q)
    return f"{p.dest}，{p.weight}，{q.dest}，{q.weight}"


out = main()
OPTIONS = {"ア": "5，24，4，30", "イ": "5，24，5，24", "ウ": "5，12，5，24", "エ": "5，12，4，30", "オ": "7，10，4，30"}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == out
    notes[mark] = f"選択肢 {s} / 実行結果 {out} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
