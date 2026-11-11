"""
alg-0081（再帰関数の終了条件）のトレース表を作るプログラム。
関数 total の空欄に正解（ウ：a は 1，b は 1）を入れて，解説の例 total(3) を動かし，
呼び出したときと戻るときのそれぞれで，呼出し・n・行った処理・戻り値を，トレース表の1行として JSON の配列で出力します。
"""
import json


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def total(n):
    if n == 1:  # 空欄 a：1
        emit([f"total({n})", n, "終了条件 → 1 を返す", 1])
        return 1  # 空欄 b：1
    emit([f"total({n})", n, f"{n} ＋ total({n - 1}) を求める", "－"])
    r = n + total(n - 1)
    emit([f"total({n})", n, f"{n} ＋ {r - n} ＝ {r} を返す", r])
    return r


assert total(3) == 6
