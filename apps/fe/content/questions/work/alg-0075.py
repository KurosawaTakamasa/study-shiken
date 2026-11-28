"""
alg-0075（再帰呼出しと出力の順序）のトレース表を作るプログラム。
手続 p を p(4) として動かし（正解はア：1, 2, 3, 1, 4, 1, 2），「n を出力する」の行が実行されるたびに，
そのときの呼出しの経路（どの呼出しの中か）・出力する n・それまでの出力を，トレース表の1行として JSON の配列で出力します。
"""
import json


def emit(row):
    """トレース表の1行を，文字列の配列の JSON として出力する"""
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


out = []


def p(n, path):
    """path は，p(4) からここまでの呼出しの経路（例：["p(4)", "p(3)"]）"""
    path = path + [f"p({n})"]
    if n <= 0:
        return
    p(n - 1, path)
    out.append(n)  # n を出力する
    emit([len(out), "→".join(path), n, ", ".join(str(v) for v in out)])
    p(n - 2, path)


p(4, [])
assert out == [1, 2, 3, 1, 4, 1, 2]
