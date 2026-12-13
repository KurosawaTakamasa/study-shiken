"""
alg-0299（奥行きのある細長い車庫から目的の車を出すために，手前の車をいったん道路へ出す回数）のトレース表を作るプログラム。
車庫はスタック（出入口側の車からしか出せない），道路はキュー（先に出した車から先に車庫へ戻す）です。
countMoves({2, 5, 1, 4, 3, 7, 6}, {4, 3, 5}) を動かし，依頼1件ごとの値をトレース表の1行として出力します。
あわせて，解答群の誤りの選択肢が，それぞれの誤解（出した順と逆に戻す，最初の並びだけで数える，
目的の車も数える，戻す回数も数える）から出る値であることを assert で確かめます。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(values):
    return "{" + ", ".join(str(v) for v in values) + "}"


def count_moves(garage_values, order_values, trace=False, back="queue", count_target=False, count_back=False):
    """擬似言語の countMoves を書き直したもの。back="stack" は，出した順と逆に戻す誤解"""
    garage = Array(garage_values)
    orders = Array(order_values)
    top = garage.length
    moves = 0
    for i in range(1, orders.length + 1):
        road = Array([])
        while garage[top] != orders[i]:
            road.append(garage[top])
            top -= 1
            moves += 1
        top -= 1  # 目的の車を出す
        if count_target:
            moves += 1
        order = range(1, road.length + 1) if back == "queue" else range(road.length, 0, -1)
        for head in order:
            top += 1
            garage[top] = road[head]
            if count_back:
                moves += 1
        if trace:
            emit([i, orders[i], road.length, moves, fmt(garage[k] for k in range(1, top + 1))])
    return moves


GARAGE = [2, 5, 1, 4, 3, 7, 6]
ORDERS = [4, 3, 5]

answer = count_moves(GARAGE, ORDERS, trace=True)
assert answer == 6

CHOICES = {"ア": 6, "イ": 8, "ウ": 9, "エ": 10, "オ": 12}
assert [k for k, v in CHOICES.items() if v == answer] == ["ア"]
# イ：道路に出した車を，出した順と逆に戻す（車庫の並びが変わらない）と考えた
assert count_moves(GARAGE, ORDERS, back="stack") == CHOICES["イ"]
# ウ：目的の車を出す回数（依頼の数 3）も数えた
assert count_moves(GARAGE, ORDERS, count_target=True) == CHOICES["ウ"]
# エ：最初の並びのまま，目的の車より出入口側にある車の数を足した（3 + 2 + 5）
assert sum(len(GARAGE) - 1 - GARAGE.index(c) for c in ORDERS) == CHOICES["エ"]
# オ：道路から車庫へ戻す回数も数えた
assert count_moves(GARAGE, ORDERS, count_back=True) == CHOICES["オ"]
