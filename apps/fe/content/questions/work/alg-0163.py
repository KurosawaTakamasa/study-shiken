"""
alg-0163（ポイントを使った支払と，支払額に付くポイント）のトレース表を作るプログラム。
関数 newPoints(1280, 300) を動かし，代入のたびに変数とその値を，トレース表の1行として出力します。
あわせて，解答群のうち正解だけが戻り値と一致することを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def new_points(price, have, trace=False):
    use = have
    if trace:
        emit(["use ← have", "use", use])
    if use > price:
        use = price
        if trace:
            emit(["use ← price", "use", use])
    pay = price - use
    if trace:
        emit(["pay ← price − use", "pay", pay])
    earn = pay // 100
    if trace:
        emit(["earn ← pay ÷ 100 の商", "earn", earn])
    result = have - use + earn
    if trace:
        emit(["return have − use + earn", "戻り値", result])
    return result


assert new_points(1280, 300, trace=True) == 9
assert new_points(250, 300) == 50  # ポイントの方が多いときは，使い切らずに残る
CHOICES = {"ア": "9", "イ": "10", "ウ": "12", "エ": "309"}
assert [k for k, v in CHOICES.items() if v == str(new_points(1280, 300))] == ["ア"]
