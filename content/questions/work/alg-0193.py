"""
alg-0193（引数で受け取ったインスタンスの変更と，仮引数への新しいインスタンスの代入）のトレース表を作るプログラム。
手続 fix(p, q) を1行ずつ動かし，各行の実行後の「x が参照するもの・y が参照するもの・p と q のメンバ変数」を
トレース表の1行として出力します。
あわせて，解答群の誤りの選択肢が，どの誤解から来るかを，誤解どおりに動く別のモデルで確かめ，
正しい動き（Python の参照の受渡しは擬似言語と同じ）と一致する選択肢が正解だけであることを assert で確かめます。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Label:
    def __init__(self, d, w):
        self.dest = d
        self.weight = w


def show(o):
    return f"({o.dest}, {o.weight})"


def fix(x, y, p=None, q=None, trace=False):
    """擬似言語の手続 fix をそのまま書き直したもの（p，q はトレース表に呼出し元の値を出すためだけに受け取る）"""
    names = {}

    def name(o):
        if o is p:
            return "p と同じ"
        if o is q:
            return "q と同じ"
        return names.get(id(o), "新しいインスタンス")

    def row(line):
        if trace:
            emit([line, name(x), name(y), show(y), show(p), show(q)])

    x.weight = x.weight + 2
    row("x.weight ← x.weight + 2")
    y = Label(y.dest + 1, y.weight + 5)
    row("y ← Label(y.dest + 1, y.weight + 5)")
    y.weight = y.weight + 1
    row("y.weight ← y.weight + 1")
    x.dest = y.dest
    row("x.dest ← y.dest")
    y = x
    row("y ← x")
    y.weight = y.weight * 2
    row("y.weight ← y.weight × 2")


def main(trace=False):
    p = Label(7, 10)
    q = Label(4, 30)
    fix(p, q, p, q, trace)
    return f"{p.dest}，{p.weight}，{q.dest}，{q.weight}"


CORRECT = main(trace=True)


# ---- ここから下は，誤解どおりに動かしたときの出力（誤りの選択肢の根拠） ----
def wrong_alias():
    """誤解1：仮引数への代入が呼出し元の変数にも反映される（y ← … で q も付け替わる）と考える"""
    p = Label(7, 10)
    q = Label(4, 30)
    p.weight += 2
    q = Label(q.dest + 1, q.weight + 5)
    q.weight += 1
    p.dest = q.dest
    q = p
    q.weight *= 2
    return f"{p.dest}，{p.weight}，{q.dest}，{q.weight}"


def wrong_copy():
    """誤解2：手続にはインスタンスの複製が渡され，手続の中の変更は一切反映されないと考える"""
    return "7，10，4，30"


def wrong_overwrite():
    """誤解3：y ← … は「y が参照するインスタンスの中身を書き換える」ことだと考える（参照の付替えと考えない）"""
    p = Label(7, 10)
    q = Label(4, 30)
    p.weight += 2
    q.dest, q.weight = q.dest + 1, q.weight + 5
    q.weight += 1
    p.dest = q.dest
    q.dest, q.weight = p.dest, p.weight  # y ← x を「中身の写し」と考える
    q.weight *= 2
    return f"{p.dest}，{p.weight}，{q.dest}，{q.weight}"


def wrong_no_alias():
    """誤解4：y ← x の後の y.weight の書換えが，x（＝p）のインスタンスには及ばないと考える"""
    p = Label(7, 10)
    q = Label(4, 30)
    p.weight += 2
    y = Label(q.dest + 1, q.weight + 5)
    y.weight += 1
    p.dest = y.dest
    return f"{p.dest}，{p.weight}，{q.dest}，{q.weight}"


CHOICES = {
    "ア": "5，24，4，30",
    "イ": "5，24，5，24",
    "ウ": "5，12，5，24",
    "エ": "5，12，4，30",
    "オ": "7，10，4，30",
}
assert CORRECT == CHOICES["ア"]
assert wrong_alias() == CHOICES["イ"]
assert wrong_overwrite() == CHOICES["ウ"]
assert wrong_no_alias() == CHOICES["エ"]
assert wrong_copy() == CHOICES["オ"]
# 選択肢は全て異なり，正しい動きの出力と一致するのは「ア」だけ
assert len(set(CHOICES.values())) == len(CHOICES)
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ア"]
