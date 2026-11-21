"""
alg-0219（一つの配列の両端から伸びる二つのスタック：満杯の判定）のトレース表を作るプログラム。
空欄 a，b に正解（topA + 1 が topB と等しい，topB − 1）を入れて手続 main を動かし，
操作ごとに 操作・戻り値（pop のとき）・topA・topB・buf・fail を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが，二つのスタックを別々に数える方法と同じ動きになること，
誤りの選択肢の値がどの誤解から来るかを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError

N = 6
OPS = [("A", 1), ("A", 2), ("B", 9), ("A", 3), ("A", 4), ("B", 8), ("B", 7),
       ("popA", None), ("B", 7), ("A", 5), ("popB", None), ("A", 5), ("A", 6)]

A = {
    "topA + 1 が topB と等しい": lambda ta, tb: ta + 1 == tb,
    "topA + 2 が topB と等しい": lambda ta, tb: ta + 2 == tb,
    "topA が topB と等しい": lambda ta, tb: ta == tb,
}
B = {
    "topB − 1": lambda tb: tb - 1,
    "topB + 1": lambda tb: tb + 1,
}


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def run(a, b, ops, n=N, trace=False):
    buf = Array([0] * n)
    top_a, top_b, fail = 0, n + 1, 0
    pops = []
    full = lambda: A[a](top_a, top_b)
    for op, x in ops:
        ret = "−"
        if op == "A":
            label = f"pushA({x})"
            if full():
                fail += 1
            else:
                top_a += 1
                buf[top_a] = x
        elif op == "B":
            label = f"pushB({x})"
            if full():
                fail += 1
            else:
                top_b = B[b](top_b)
                buf[top_b] = x
        elif op == "popA":
            label = "popA()"
            ret = buf[top_a]
            top_a -= 1
            pops.append(ret)
        else:
            label = "popB()"
            ret = buf[top_b]
            top_b += 1
            pops.append(ret)
        if trace:
            emit([label, ret, top_a, top_b, fmt(buf), fail])
    return fmt(buf), fail, pops


def run_half(ops, n=N):
    """配列を半分ずつに分け，A は 1〜3，B は 6〜4 だけを使うと考えた場合（誤解の再現）"""
    buf = Array([0] * n)
    h = n // 2
    top_a, top_b, fail = 0, n + 1, 0
    for op, x in ops:
        if op == "A":
            if top_a == h:
                fail += 1
            else:
                top_a += 1
                buf[top_a] = x
        elif op == "B":
            if top_b == h + 1:
                fail += 1
            else:
                top_b -= 1
                buf[top_b] = x
        elif op == "popA":
            top_a -= 1
        else:
            top_b += 1
    return fmt(buf), fail


def model(ops, n=N):
    """二つのスタックを別々のリストで持ち，合計の個数が n に達したら失敗とする（確かめ用の別の方法）"""
    sa, sb, fail, pops = [], [], 0, []
    for op, x in ops:
        if op in ("A", "B"):
            if len(sa) + len(sb) == n:
                fail += 1
            else:
                (sa if op == "A" else sb).append(x)
        elif op == "popA":
            pops.append(sa.pop())
        else:
            pops.append(sb.pop())
    return sa, sb, fail, pops


OK_A, OK_B = "topA + 1 が topB と等しい", "topB − 1"
CORRECT = run(OK_A, OK_B, OPS, trace=True)
assert CORRECT[:2] == ("{1, 2, 3, 5, 8, 9}", 3)

CHOICES = {
    "ア": (OK_A, "topB + 1", "{1, 2, 3, 5, 8, 9}", 3),
    "イ": (OK_A, OK_B) + run_half(OPS),
    "ウ": (OK_A, OK_B, "{1, 2, 3, 5, 8, 9}", 3),
    "エ": ("topA + 2 が topB と等しい", OK_B) + run(
        "topA + 2 が topB と等しい", OK_B, OPS)[:2],
    "オ": ("topA が topB と等しい", OK_B) + run("topA が topB と等しい", OK_B, OPS)[:2],
}
assert CHOICES["イ"][2:] == ("{1, 2, 5, 7, 8, 9}", 4), CHOICES["イ"]
assert CHOICES["エ"][2:] == ("{1, 2, 3, 5, 7, 9}", 4), CHOICES["エ"]
assert CHOICES["オ"][2:] == ("{1, 2, 7, 5, 8, 9}", 2), CHOICES["オ"]
# ア：b を topB + 1 にすると，最初の pushB で要素番号 8 に書き込もうとして範囲の外になる
try:
    run(OK_A, "topB + 1", OPS)
    raise AssertionError("範囲の外にならなかった")
except PseudoIndexError:
    pass


def agrees(a, b, ops, n):
    try:
        buf, fail, pops = run(a, b, ops, n)
    except PseudoIndexError:
        return False
    sa, sb, mfail, mpops = model(ops, n)
    return fail == mfail and pops == mpops


# 乱数で作った操作の列で，別の方法と常に一致する a，b の組合せが正解だけであることを確かめる
random.seed(219)
TESTS = [(OPS, N)]
for _ in range(300):
    n = random.randint(1, 8)
    ops, ca, cb = [], 0, 0
    for _ in range(random.randint(1, 25)):
        r = random.random()
        if r < 0.2 and ca > 0:
            ops.append(("popA", None)); ca -= 1
        elif r < 0.4 and cb > 0:
            ops.append(("popB", None)); cb -= 1
        else:
            side = random.choice("AB")
            ops.append((side, random.randint(1, 9)))
            if ca + cb < n:
                if side == "A":
                    ca += 1
                else:
                    cb += 1
    TESTS.append((ops, n))
good = {(a, b) for a in A for b in B if all(agrees(a, b, ops, n) for ops, n in TESTS)}
assert good == {(OK_A, OK_B)}
assert [c for c, (a, b, buf, f) in CHOICES.items() if (a, b) in good and (buf, f) == CORRECT[:2]] == ["ウ"]
