"""
alg-0146（後退の記号 # を含む入力文字列の処理）のトレース表を作るプログラム。
edit("ab###cd#e") を動かし，繰返しの1回ごとに i，s の i 文字目，処理，処理後の w，t[1]〜t[w] を出力する。
あわせて，解答群の空欄 a の候補ごとにプログラムを動かし，正解の組合せだけが条件を満たすことを確かめる。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, Array2D, PseudoIndexError, div, mod  # noqa: E402,F401


def out(row):
    """トレース表の1行を、文字列の配列の JSON として出力する（照合スクリプトが読む形）"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


CONDS = {
    "w > 0": lambda w: w > 0,
    "w > 1": lambda w: w > 1,
    "w ≧ 0": lambda w: w >= 0,
}


def edit(s, cond, trace=False):
    """問題文の手続 edit。出力する文字列を返す。cond は空欄 a の条件"""
    n = len(s)
    t = Array.of_length(n)  # 要素数 n の文字型の配列
    w = 0
    for i in range(1, n + 1):
        c = s[i - 1]  # s の i 文字目の文字
        if c == "#":
            if cond(w):
                w = w - 1
                act = "w ← w − 1"
            else:
                act = "何もしない"
        else:
            w = w + 1
            t[w] = c
            act = f"t[{w}] ← \"{c}\""
        if trace:
            out([i, c, act, w, "".join(t[k] for k in range(1, w + 1)) or "（なし）"])
    return "".join(t[k] for k in range(1, w + 1))


def reference(s):
    """問題文の説明どおりの結果（# は，直前に残っている文字があれば1文字消す）"""
    buf = []
    for c in s:
        if c == "#":
            if buf:
                buf.pop()
        else:
            buf.append(c)
    return "".join(buf)


def run(s, cond):
    try:
        return edit(s, cond)
    except PseudoIndexError:
        return "（実行時エラー）"


target = "ab###cd#e"
result = edit(target, CONDS["w > 0"], trace=True)
assert result == "ce"

# 空欄 a の候補が，問題文の説明どおりに動くかを，いくつかの入力で確かめる
tests = ["ab###cd#e", "a#b", "#a", "abc##", "x", "##", "ab#c##d"]
good_a = [a for a, f in CONDS.items() if all(run(s, f) == reference(s) for s in tests)]
assert good_a == ["w > 0"], good_a
assert run(target, CONDS["w > 1"]) == "ace"
assert run(target, CONDS["w ≧ 0"]) == "（実行時エラー）"

choices = {
    "ア": ("w > 0", "ace"),
    "イ": ("w > 0", "ce"),
    "ウ": ("w > 1", "ace"),
    "エ": ("w > 1", "ce"),
    "オ": ("w ≧ 0", "ce"),
}
# 条件：a が説明どおりに動く候補であり，かつ b がそのプログラムの出力と一致する
ok = [k for k, (a, b) in choices.items() if a in good_a and run(target, CONDS[a]) == b]
assert ok == ["イ"], ok
