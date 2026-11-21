"""
alg-0191（互いに取り合わない位置に駒を置く方法を数える再帰）のトレース表を作るプログラム。
n が 4 のときに place(1) を動かし，手続 place が呼び出されるたびに，
呼出しの順番・row・その時点で 1〜row − 1 行目に置いてある駒の列・その行で駒を置ける列（safe が true を返す列）を，
トレース表の1行として出力します（row が n より大きい呼出しでは，cnt を増やした後の値を書きます）。
あわせて，解答群のうち正解の組合せだけが，問題文の決まりどおりに置き方を数えられること，
誤りの選択肢はどれも正しく数えられないことを assert で確かめます（print はしません）。
"""
import itertools
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def run(n, a="abs", b="used[c]", trace=False):
    """
    擬似言語のプログラムを，そのまま書き直したもの。戻り値は place(1) の後の cnt。
      a … 空欄 a。"abs"：(row − r) が abs(c − pos[r]) と等しい，"one"：(row − r) が (c − pos[r]) と等しい
      b … 空欄 b。"used[c]"：used[c] ← false，"pos[row]"：pos[row] ← 0
    """
    pos = Array([0] * n)
    used = Array([False] * n)
    state = {"cnt": 0, "calls": 0}

    def safe(row, c):
        if used[c]:
            return False
        for r in range(1, row):
            if a == "abs":
                hit = (row - r) == abs(c - pos[r])
            else:
                hit = (row - r) == (c - pos[r])
            if hit:
                return False
        return True

    def place(row):
        state["calls"] += 1
        if row > n:
            state["cnt"] += 1
            if trace:
                placed = "，".join(str(pos[r]) for r in range(1, n + 1))
                emit([state["calls"], row, placed, f"（cnt を {state['cnt']} にする）"])
            return
        if trace:
            placed = "，".join(str(pos[r]) for r in range(1, row)) or "なし"
            ok = "，".join(str(c) for c in range(1, n + 1) if safe(row, c)) or "なし"
            emit([state["calls"], row, placed, ok])
        for c in range(1, n + 1):
            if safe(row, c):
                pos[row] = c
                used[c] = True
                place(row + 1)
                if b == "used[c]":
                    used[c] = False
                else:
                    pos[row] = 0

    place(1)
    return state["cnt"]


def brute(n):
    """問題文の決まり（同じ列・同じ斜めに二つ以上置かない）だけから，総当たりで置き方を数える"""
    total = 0
    for p in itertools.permutations(range(1, n + 1)):
        if all(abs(p[i] - p[j]) != j - i for i in range(n) for j in range(i + 1, n)):
            total += 1
    return total


assert run(4, trace=True) == 2 == brute(4)
assert run(5) == 10 == brute(5)
assert run(6) == 4 == brute(6)

# 読み違えたときの値
assert run(4, a="one") == 7  # 斜めを片方の向きしか調べない
assert run(4, b="pos[row]") == 0  # 列の印を戻さない
assert run(4, a="one", b="pos[row]") == 0

# 解答群（a，b，c）。正解の組合せだけが「n が 4〜6 で総当たりと同じ数になり，n が 4 のときの cnt が c と等しい」
CHOICES = {
    "ア": ("one", "used[c]", 2),
    "イ": ("one", "pos[row]", 7),
    "ウ": ("abs", "pos[row]", 2),
    "エ": ("abs", "pos[row]", 7),
    "オ": ("abs", "used[c]", 2),
    "カ": ("abs", "used[c]", 7),
}
ok = []
for label, (a, b, c) in CHOICES.items():
    if all(run(n, a, b) == brute(n) for n in (4, 5, 6)) and run(4, a, b) == c:
        ok.append(label)
assert ok == ["オ"], ok
