"""
alg-0061：値を範囲内に収める（clamp）
  関数 clamp(x, lo, hi)（lo ≦ hi）は，x < lo なら lo，x > hi なら hi，それ以外なら x を返す。
  return の式（空欄）に当てはまるものを選ぶ。

確かめ方：
  各選択肢の式で clamp を作り，lo ≦ hi を満たすいろいろな (x, lo, hi) で，
  問題文の定義どおりの値（期待値）と一致するかを調べる。
  範囲の下・中・上，境界ちょうど（x = lo，x = hi），lo = hi，負の数も試す。
"""
from pseudo import report


def pmax(a, b):   # 関数 max：二つの引数のうち大きい方を返す
    return a if a >= b else b


def pmin(a, b):   # 関数 min：二つの引数のうち小さい方を返す
    return a if a <= b else b


def expected(x, lo, hi):
    # 問題文の定義をそのまま書いたもの（比べる基準）
    if x < lo:
        return lo
    if x > hi:
        return hi
    return x


# ○整数型: clamp(整数型: x, 整数型: lo, 整数型: hi)
#   return {{}}   ← 各選択肢の式
OPTIONS = {
    "ア": lambda x, lo, hi: pmax(lo, pmin(x, hi)),
    "イ": lambda x, lo, hi: pmin(lo, pmax(x, hi)),
    "ウ": lambda x, lo, hi: pmax(hi, pmin(x, lo)),
    "エ": lambda x, lo, hi: pmin(pmax(x, lo), lo),
}

# lo ≦ hi を満たす入力をまんべんなく作る（-3〜3 のすべての組合せ）
CASES = [(x, lo, hi) for x in range(-3, 4) for lo in range(-3, 4) for hi in range(lo, 4)]

correct, notes = [], {}
for mark, f in OPTIONS.items():
    bad = [(c, f(*c), expected(*c)) for c in CASES if f(*c) != expected(*c)]
    sample = {c: f(*c) for c in [(5, 1, 10), (-2, 1, 10), (20, 1, 10), (1, 1, 10), (10, 1, 10), (4, 4, 4)]}
    if not bad:
        correct.append(mark)
        notes[mark] = f"{len(CASES)} 通りの入力すべてで定義どおり。例 {sample}"
    else:
        c, got, exp = bad[0]
        notes[mark] = f"{len(bad)}/{len(CASES)} 通りで不一致。例 (x,lo,hi)={c} で {got}（正しくは {exp}）。例 {sample}"
    print(mark, notes[mark])

report(correct, notes)
