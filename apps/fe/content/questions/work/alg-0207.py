"""
alg-0207（通れない交差点がある格子の道順の数：求めた結果を覚えておく再帰）のトレース表を作るプログラム。
空欄 a に正解（0）を入れて，問題文の表の街（4×4。交差点 (1, 3) と (2, 3) が通れない）で paths(1, 1) を動かし，
★の行（memo[r, c] に値を格納する行）が実行されるたびに，何回目か・r・c・paths(r + 1, c) の戻り値・
paths(r, c + 1) の戻り値・格納した値を，トレース表の1行として出力します（格納した順）。
あわせて，解答群のうち正解の組合せだけが，
  ・関数として正しく動く（全ての道順を一つずつたどって数えた結果と一致する）
  ・問題文の街での戻り値と，★の行の実行回数が一致する
の両方を満たすことを assert で確かめます（print はしません）。
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Town:
    """
    問題文の大域変数（R，C，blocked，memo）と関数 paths をまとめたもの。
    a … 空欄 a に入れる値（範囲の外・通れない交差点のときの戻り値）
    use_memo … False にすると，memo を調べる if 文を取り除いた場合（覚えておかない再帰）になる
    """

    def __init__(self, rows, a=0, use_memo=True, trace=False):
        # rows：各行が "○"（通れる）と "×"（通れない）の並び
        self.blocked = Array2D([[ch == "×" for ch in row] for row in rows])
        self.R = self.blocked.rows
        self.C = self.blocked.cols
        self.memo = Array2D.of_size(self.R, self.C, -1)
        self.a = a
        self.use_memo = use_memo
        self.trace = trace
        self.star = 0  # ★の行を実行した回数

    def paths(self, r, c):
        if r > self.R or c > self.C:
            return self.a
        if self.blocked[r, c] is True:
            return self.a
        if r == self.R and c == self.C:
            return 1
        if self.use_memo and self.memo[r, c] != -1:
            return self.memo[r, c]
        down = self.paths(r + 1, c)
        right = self.paths(r, c + 1)
        self.memo[r, c] = down + right  # ★
        self.star += 1
        if self.trace:
            emit([self.star, r, c, down, right, self.memo[r, c]])
        return self.memo[r, c]


def brute(rows):
    """出発地から，東か南へ1区画ずつ進む道順を全てたどって数える（確かめ用の別の方法）"""
    R, C = len(rows), len(rows[0])

    def go(r, c):
        if r > R or c > C or rows[r - 1][c - 1] == "×":
            return 0
        if r == R and c == C:
            return 1
        return go(r + 1, c) + go(r, c + 1)

    return go(1, 1)


EXAMPLE = ["○○×○", "○○×○", "○○○○", "○○○○"]

t = Town(EXAMPLE, trace=True)
assert t.paths(1, 1) == 10 and t.star == 11 and brute(EXAMPLE) == 10


def random_town(rng):
    R, C = rng.randint(1, 5), rng.randint(1, 5)
    rows = [["×" if rng.random() < 0.25 else "○" for _ in range(C)] for _ in range(R)]
    rows[0][0] = "○"
    rows[R - 1][C - 1] = "○"
    return ["".join(r) for r in rows]


rng = random.Random(207)
CASES = [EXAMPLE] + [random_town(rng) for _ in range(500)]


def works(a):
    return all(Town(c, a).paths(1, 1) == brute(c) for c in CASES)


CHOICES = {
    "ア": (0, 10, 11),
    "イ": (0, 10, 13),
    "ウ": (0, 10, 27),
    "エ": (0, 20, 11),
    "オ": (1, 10, 11),
    "カ": (1, 28, 27),
}


def ok(a, b, c):
    town = Town(EXAMPLE, a)
    return works(a) and town.paths(1, 1) == b and town.star == c


assert [k for k, v in CHOICES.items() if ok(*v)] == ["ア"]
assert works(0) and not works(1)
# 誤りの選択肢の根拠（解説の choiceNotes）
assert math.comb(6, 3) == 20 == brute(["○○○○"] * 4)  # エ：通れない交差点がない場合の道順の数
no_memo = Town(EXAMPLE, 0, use_memo=False)
assert no_memo.paths(1, 1) == 10 and no_memo.star == 27  # ウ：覚えておかない場合の★の行の実行回数
one = Town(EXAMPLE, 1)
assert one.paths(1, 1) == 28 and one.star == 11  # オ・カ：a が 1 の場合の戻り値
# イ：通れる交差点は 14 か所。目的地を除くと 13 か所だが，(1, 4) と (2, 4) には出発地からたどり着けない
assert sum(row.count("○") for row in EXAMPLE) - 1 == 13
assert t.memo[1, 4] == -1 and t.memo[2, 4] == -1
