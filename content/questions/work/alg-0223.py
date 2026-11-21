"""
alg-0223（正しく対応した括弧の並びを全て作る再帰）のトレース表を作るプログラム。
空欄 a に正解（close > open）を入れて gen("", 3, 3) を動かし，関数が呼び出されるたびに，
呼出しの深さ・s・open・close・出力したか をトレース表の1行として（呼出しの順に）出力します。
あわせて，解答群のうち正解の組合せだけが，括弧1〜6組の全てで「正しく対応した並びを全て，1回ずつ」出力し，
かつ記述中の b（括弧3組のときの出力の個数）と c（4番目の出力）が合っていることを assert で確かめます（print はしません）。
"""
import itertools
import json

def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


COND = {
    "close > open": lambda o, c: c > o,
    "close > 0": lambda o, c: c > 0,
    "close ≧ open": lambda o, c: c >= o,
}


class Endless(Exception):
    pass


def gen(s, open_, close, a, out, rows=None, depth=1, order="開き括弧が先"):
    """問題文の gen。order は，誤答 エ（呼び出す順序の取り違え）を確かめるときだけ変える"""
    if len(out) > 10000 or depth > 50:
        raise Endless()
    if rows is not None:
        rows.append([depth, f"\"{s}\"", open_, close, "−"])
        idx = len(rows) - 1
    if open_ == 0 and close == 0:
        out.append(s)
        if rows is not None:
            rows[idx][4] = "出力する"
        return

    def put_open():
        if open_ > 0:
            gen(s + "(", open_ - 1, close, a, out, rows, depth + 1, order)

    def put_close():
        if COND[a](open_, close):
            gen(s + ")", open_, close - 1, a, out, rows, depth + 1, order)

    if order == "開き括弧が先":
        put_open()
        put_close()
    else:
        put_close()
        put_open()


def balanced(s):
    bal = 0
    for ch in s:
        bal += 1 if ch == "(" else -1
        if bal < 0:
            return False
    return bal == 0


def all_balanced(n):
    return sorted("".join(p) for p in set(itertools.product("()", repeat=2 * n)) if balanced("".join(p)))


def run(n, a, order="開き括弧が先"):
    out = []
    try:
        gen("", n, n, a, out, order=order)
    except (Endless, RecursionError):
        return None
    return out


if __name__ == "__main__":
    rows = []
    out = []
    gen("", 3, 3, "close > open", out, rows)
    assert out == ["((()))", "(()())", "(())()", "()(())", "()()()"]
    for r in rows:
        emit(r)

    # 選択肢：(a，b：出力の個数，c：4番目に出力される文字列)。エ は a は正しいが，順序を取り違えて c を読んだもの
    CHOICES = {
        "ア": ("close > 0", 20, "(()))("),
        "イ": ("close ≧ open", 14, "(()))("),
        "ウ": ("close > open", 5, "()(())"),
        "エ": ("close > open", 5, "(()())"),
    }

    def ok(a, b, c):
        for n in range(1, 7):
            r = run(n, a)
            if r is None or sorted(r) != all_balanced(n) or len(set(r)) != len(r):
                return False
        r = run(3, a)
        return len(r) == b and r[3] == c

    assert [k for k, v in CHOICES.items() if ok(*v)] == ["ウ"]

    # 誤答の値の根拠
    assert len(run(3, "close > 0")) == 20 and run(3, "close > 0")[3] == "(()))("
    assert len(run(3, "close ≧ open")) == 14 and run(3, "close ≧ open")[3] == "(()))("
    assert run(3, "close > open", order="閉じ括弧が先")[3] == "(()())"
