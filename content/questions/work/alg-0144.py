"""
alg-0144（二重扉の状態遷移：一方が開いている間は他方を開けない）のトレース表を作るプログラム。
main の繰返しの1回ごとに，i，対象，操作，成否，処理後の x.state，y.state，x.fails，y.fails を出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Door:
    """mode は誤りの再現用。"lock_open"：開いている扉も施錠できる（施錠で閉まる）と考えた場合"""

    def __init__(self, mode):
        self.state = "閉"
        self.fails = 0
        self.mode = mode

    def _move(self, frm, to):
        if self.state in frm:
            self.state = to
            return True
        return False

    def open(self):
        return self._move(("閉",), "開")

    def close(self):
        return self._move(("開",), "閉")

    def lock(self):
        return self._move(("閉", "開") if self.mode == "lock_open" else ("閉",), "施錠")

    def unlock(self):
        return self._move(("施錠",), "閉")


def operate(d, other, cmd, mode):
    """
    問題文の手続 operate。mode は誤りの再現用：
      "no_interlock"   … 他方の扉が開いていても開けられると考えた
      "need_closed"    … 他方の扉の状態が「閉」のときだけ開けられる（施錠中も不可）と考えた
      "no_count_inter" … 他方が開いているために開けられなかったときは失敗を数えないと考えた
    """
    if cmd == "開ける":
        blocked = {"no_interlock": False, "need_closed": other.state != "閉"}.get(mode, other.state == "開")
        if blocked:
            if mode == "no_count_inter":
                return False
            ok = False
        else:
            ok = d.open()
    elif cmd == "閉める":
        ok = d.close()
    elif cmd == "施錠":
        ok = d.lock()
    else:
        ok = d.unlock()
    if not ok:
        d.fails += 1
    return ok


def main(trace=False, mode="ok"):
    x = Door(mode)
    y = Door(mode)
    who = Array(["X", "X", "Y", "X", "Y", "Y", "X", "Y", "X", "Y", "X"])
    cmd = Array(["開ける", "施錠", "開ける", "閉める", "開ける", "施錠", "開ける", "閉める", "施錠", "開ける", "開ける"])
    for i in range(1, who.length + 1):
        if who[i] == "X":
            ok = operate(x, y, cmd[i], mode)
        else:
            ok = operate(y, x, cmd[i], mode)
        if trace:
            out([i, who[i], cmd[i], "成功" if ok else "失敗", x.state, y.state, x.fails, y.fails])
    return (x.fails, y.fails, x.state, y.state)


result = main(trace=True)
assert result == (3, 2, "施錠", "開")
assert main(mode="no_interlock") == (3, 2, "開", "開")
assert main(mode="need_closed") == (3, 3, "施錠", "閉")
assert main(mode="lock_open") == (4, 3, "施錠", "施錠")
assert main(mode="no_count_inter") == (1, 1, "施錠", "開")
choices = {
    "ア": (1, 1, "施錠", "開"),
    "イ": (3, 2, "開", "開"),
    "ウ": (3, 2, "施錠", "開"),
    "エ": (3, 3, "施錠", "閉"),
    "オ": (4, 3, "施錠", "施錠"),
}
assert [k for k, v in choices.items() if v == result] == ["ウ"]
