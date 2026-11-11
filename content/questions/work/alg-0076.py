"""
alg-0076（予約時間帯の重なりの判定）のトレース表を作るプログラム。
関数 overlap の空欄に正解（ア：(s1 < e2) and (s2 < e1)）を入れて，問題文・解説の例の3組の時間帯で呼び出し，
二つの条件の値と戻り値を，トレース表の1行として JSON の配列で出力します。
"""
import json


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def tf(b):
    """Python の True/False を，擬似言語の true/false の文字列にする"""
    return "true" if b else "false"


def overlap(s1, e1, s2, e2):
    c1 = s1 < e2
    c2 = s2 < e1
    result = c1 and c2  # 空欄：(s1 < e2) and (s2 < e1)
    emit([f"({s1}, {e1})", f"({s2}, {e2})", tf(c1), tf(c2), tf(result)])
    return result


assert overlap(600, 660, 660, 720) is False  # 接するだけ
assert overlap(600, 720, 630, 660) is True   # 一方が他方を含む
assert overlap(600, 660, 630, 720) is True   # 一部が重なる
