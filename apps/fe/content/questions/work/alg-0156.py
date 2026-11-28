"""
alg-0156（スタックを使った中置記法から後置記法への変換）のトレース表を作るプログラム。
関数 toPostfix の空欄 a に正解（prec(st[stの要素数]) ≧ prec(c)）を入れて toPostfix("a-b*(c+d)/e+f") を動かし，
1文字を処理するごとに，読んだ文字・out に追加した文字・処理後のスタック・処理後の out を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

EXPR = "a-b*(c+d)/e+f"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def prec(c):
    if c == "*" or c == "/":
        return 2
    elif c == "+" or c == "-":
        return 1
    return 0


def to_postfix(s, cond, trace=False):
    st = Array([])
    out = ""
    for i in range(1, len(s) + 1):
        c = s[i - 1]
        added = ""
        if c == "(":
            st.append(c)
        elif c == ")":
            while st[st.length] != "(":
                added += st[st.length]
                st.remove_last()
            st.remove_last()
        elif prec(c) > 0:
            # and は，左側が偽なら右側を評価しない（問題文の注記どおり）
            while st.length > 0 and cond(prec(st[st.length]), prec(c)):
                added += st[st.length]
                st.remove_last()
            st.append(c)
        else:
            added += c
        out += added
        if trace:
            emit([i, c, added if added else "なし", "".join(st) if st.length > 0 else "（空）", out])
    added = ""
    while st.length > 0:
        added += st[st.length]
        st.remove_last()
    out += added
    if trace:
        emit(["終了", "－", added if added else "なし", "（空）", out])
    return out


CONDS = {
    "prec(st[stの要素数]) ≧ prec(c)": lambda top, c: top >= c,
    "prec(st[stの要素数]) > prec(c)": lambda top, c: top > c,
    "prec(st[stの要素数]) ≦ prec(c)": lambda top, c: top <= c,
}

A = "prec(st[stの要素数]) ≧ prec(c)"
assert to_postfix(EXPR, CONDS[A], trace=True) == "abcd+*e/-f+"


def evaluate_postfix(p, env):
    stack = []
    for ch in p:
        if ch in "+-*/":
            y = stack.pop()
            x = stack.pop()
            stack.append({"+": x + y, "-": x - y, "*": x * y, "/": x / y}[ch])
        else:
            stack.append(env[ch])
    return stack[0]


CHOICES = {
    "ア": ("prec(st[stの要素数]) > prec(c)", "abcd+e/*f+-"),
    "イ": ("prec(st[stの要素数]) ≧ prec(c)", "abcd+*e/-f+"),
    "ウ": ("prec(st[stの要素数]) ≧ prec(c)", "abcd+e/*-f+"),
    "エ": ("prec(st[stの要素数]) ≦ prec(c)", "abcd+*e/-f+"),
    "オ": ("prec(st[stの要素数]) > prec(c)", "abcd+*e/-f+"),
}


def ok(a, b):
    # 条件1：いろいろな式で，変換した後置記法の値が，元の式（左から計算・* と / が優先）の値と同じになる
    env = {"a": 7, "b": 3, "c": 2, "d": 5, "e": 4, "f": 6}
    for e in (EXPR, "a-b-c", "a/b/c", "a-b+c", "a*b+c*d", "(a+b)*(c-d)/e", "a+b*c-d/e*f"):
        try:
            p = to_postfix(e, CONDS[a])
        except IndexError:
            return False  # 実行時エラー（空のスタックの参照など）になる選択肢は誤り
        if abs(evaluate_postfix(p, env) - eval(e, {}, env)) > 1e-9:
            return False
    # 条件2：toPostfix("a-b*(c+d)/e+f") の戻り値が b
    return to_postfix(EXPR, CONDS[a]) == b


assert [k for k, v in CHOICES.items() if ok(*v)] == ["イ"]
