# alg-0299：車庫（スタック）と道路（キュー）。countMoves を擬似言語どおりに書き直して実行する。
from pseudo import Array, report


def count_moves(garage_list, orders_list):
    garage = Array(garage_list)
    orders = Array(orders_list)
    top = garage.length
    moves = 0
    for i in range(1, orders.length + 1):
        road = Array([])
        while garage[top] != orders[i]:
            road.append(garage[top])
            top -= 1
            moves += 1
        top -= 1  # 目的の車を出す
        for k in range(1, road.length + 1):
            top += 1
            garage[top] = road[k]
    return moves


def brute(garage_list, orders_list):
    """問題文の説明どおりの操作を list で素直に行う（確かめ用）"""
    g = list(garage_list)  # 末尾が出入口側
    moves = 0
    for o in orders_list:
        road = []
        while g[-1] != o:
            road.append(g.pop())
            moves += 1
        g.pop()
        for c in road:  # 先に道路へ出した車から順に戻す
            g.append(c)
    return moves


got = count_moves([2, 5, 1, 4, 3, 7, 6], [4, 3, 5])
ref = brute([2, 5, 1, 4, 3, 7, 6], [4, 3, 5])
# 境界：目的の車が一番手前／一番奥／1台だけ
extra = [([1], [1]), ([1, 2, 3], [3, 2, 1]), ([1, 2, 3], [1, 2, 3])]
for g, o in extra:
    assert count_moves(g, o) == brute(g, o), (g, o)
print("戻り値", got, "説明どおりの操作", ref)

OPTIONS = {"ア": 6, "イ": 8, "ウ": 9, "エ": 10, "オ": 12}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = (v == got)
    notes[mark] = f"{v}：{'戻り値と一致' if ok else f'戻り値 {got} と違う'}"
    if ok:
        correct.append(mark)
report(correct, notes)
