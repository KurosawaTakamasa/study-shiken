"""
alg-0178（利用数を数えて共有データを解放するしくみ：参照カウント）のトレース表を作るプログラム。
手続 main を1文ずつ動かし，文を実行した直後の x と y の (count, freed) を，トレース表の1行として出力します。
あわせて，誤りの選択肢が，それぞれの取り違え（変数の代入でも count が増える／同じ Handle の2回目の release でも減る／
x と y を取り違える）から出てくる値であること，正解の選択肢がただ一つであることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Buffer:
    def __init__(self):
        self.count = 0
        self.freed = False


class Handle:
    def __init__(self, b, check_released=True):
        self.buf = b
        self.released = False
        self.check_released = check_released  # False は「解放済みの Handle の release でも減る」という取り違え
        b.count = b.count + 1

    def copy(self):
        return Handle(self.buf, self.check_released)

    def release(self):
        if self.check_released and self.released:
            return
        self.released = True
        self.buf.count = self.buf.count - 1
        if self.buf.count == 0:
            self.buf.freed = True


def state(b):
    return f"({b.count}, {'true' if b.freed else 'false'})"


def main(assign="share", check_released=True, trace=False):
    """
    @param assign "share" … 変数の代入は同じ Handle を指すだけ（正しい動き）
                  "copy"  … 代入のたびに copy() と同じことが起きる，という取り違え
                  "count" … 同じ Handle を指すが，代入でも count が 1 増える，という取り違え
    @param check_released False は，解放済みの Handle の release でも count が減る，という取り違え
    """
    x, y = Buffer(), Buffer()

    def row(stmt):
        if trace:
            emit([stmt, state(x), state(y)])

    def assigned(h):
        if assign == "copy":
            return h.copy()
        if assign == "count":
            h.buf.count = h.buf.count + 1
        return h

    h1 = Handle(x, check_released)
    row("Handle: h1 ← Handle(x)")
    h2 = h1.copy()
    row("Handle: h2 ← h1.copy()")
    h3 = assigned(h2)
    row("Handle: h3 ← h2")
    h4 = Handle(y, check_released)
    row("Handle: h4 ← Handle(y)")
    h5 = h4.copy()
    row("Handle: h5 ← h4.copy()")
    h6 = h5.copy()
    row("Handle: h6 ← h5.copy()")
    h2.release()
    row("h2.release()")
    h3.release()
    row("h3.release()")
    h4.release()
    row("h4.release()")
    h5.release()
    row("h5.release()")
    h4 = assigned(h6)
    row("h4 ← h6")
    h4.release()
    row("h4.release()")
    assert x.count >= 0 and y.count >= 0  # どの取り違えでも，利用数が負になる筋書きにはしない
    freed = [n for n, b in (("x", x), ("y", y)) if b.freed]
    if len(freed) == 2:
        name = "x と y"
    elif len(freed) == 1:
        name = freed[0] + " だけ"
    else:
        name = "なし"
    return (name, str(x.count), str(y.count))


CORRECT = main(trace=True)
assert CORRECT == ("y だけ", "1", "0")

CHOICES = {
    "ア": ("x だけ", "0", "1"),
    "イ": ("y だけ", "1", "0"),
    "ウ": ("x と y", "0", "0"),
    "エ": ("なし", "1", "1"),
    "オ": ("なし", "2", "1"),
}
# ア：x と y を取り違えた（正解の x と y を入れ替えたもの）
assert CHOICES["ア"] == ("x だけ", CORRECT[2], CORRECT[1])
assert main(check_released=False) == CHOICES["ウ"]  # 同じ Handle の2回目の release でも減る，と考えた
assert main(assign="copy") == CHOICES["エ"]  # 代入でも新しい Handle ができて count が増える，と考えた
assert main(assign="count") == CHOICES["オ"]  # 代入で count だけが増える，と考えた
assert len(set(CHOICES.values())) == len(CHOICES)
assert [k for k, val in CHOICES.items() if val == CORRECT] == ["イ"]
