"""
alg-0030 のトレース表を作るプログラム（作成役の確かめ用）。
関数 grade の空欄に正解（a：score < 60，b：score < 80）を入れて，境界の値 39・40・59・60・79・80 で呼び出し，
上から順に調べた条件の結果（調べなかった条件は「－」）と戻り値を，1行の JSON の配列で出力する。
"""
import json

TABLE = {39: "D", 40: "C", 59: "C", 60: "B", 79: "B", 80: "A"}  # 問題文の表から決まる正しい評価


def grade(score):
    tf = lambda c: "真" if c else "偽"
    cols = ["－", "－", "－"]
    cols[0] = tf(score < 40)
    if score < 40:
        return "D", cols
    cols[1] = tf(score < 60)  # 空欄 a の正解
    if score < 60:
        return "C", cols
    cols[2] = tf(score < 80)  # 空欄 b の正解
    if score < 80:
        return "B", cols
    return "A", cols


for score, want in TABLE.items():
    g, cols = grade(score)
    assert g == want
    print(json.dumps([str(score)] + cols + [f'"{g}"'], ensure_ascii=False))
