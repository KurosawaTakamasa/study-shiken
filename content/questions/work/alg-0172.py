"""
alg-0172（命令の列を順に実行する：条件による飛越しと先頭への戻り）のトレース表を作るプログラム。
関数 run を run({1, 3, 4, 2}, {4, 16, 1, 2}) として動かし，命令を1回実行するたびに，
steps・実行した命令の番号 pc・命令の種類・実行後の x・次の pc を，トレース表の1行として出力します。
あわせて，解答群のうち正解だけが，問題文どおりの動きの結果と一致し，
誤りの選択肢が，よくある読み違えをしたときの結果であることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def run(ops, vals, ge=True, skip=2, trace=False):
    """
    ge=False は「x ≧ v」を「x > v」と読み違えたとき，
    skip=1 は「次の命令を飛ばす」を飛ばさずに次へ進むと読み違えたときの動き。
    """
    op, v = Array(ops), Array(vals)
    x, pc, steps = 0, 1, 0
    while pc <= op.length:
        steps += 1
        cur = pc
        if op[pc] == 1:
            x = x + v[pc]
            pc = pc + 1
        elif op[pc] == 2:
            x = x * v[pc]
            pc = pc + 1
        elif op[pc] == 3:
            if (x >= v[pc]) if ge else (x > v[pc]):
                pc = pc + skip
            else:
                pc = pc + 1
        else:
            pc = v[pc]
        if trace:
            emit([steps, cur, op[cur], x, pc])
        if steps > 1000:
            return "終わらない"
    return f"{x}，{steps}"


OPS, VALS = [1, 3, 4, 2], [4, 16, 1, 2]
CORRECT = run(OPS, VALS, trace=True)
assert CORRECT == "32，12"

CHOICES = {
    "ア": "32，12",
    "イ": "32，11",
    "ウ": "40，15",
    "エ": "16，11",
    "オ": "終わらない",
}
assert run(OPS, VALS, ge=False) == CHOICES["ウ"]  # 「x ≧ v」を「x > v」と読み違えた
assert run(OPS, VALS, skip=1) == CHOICES["オ"]  # 次の命令を飛ばさないと読み違えた
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ア"]
