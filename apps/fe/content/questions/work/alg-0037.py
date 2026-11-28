# alg-0037（2分木の後順の走査）のトレース表を作る確かめのプログラム。
# 配列で表した2分木 tree を post(1) で後順にたどり、tree[k] を出力した時点ごとに
# 「何番目の出力か・k・出力した値・それまでの出力」を1行の JSON の配列で print する。
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array

tree = Array(["+", "×", "−", "a", "b", "c", "d"])
out: list[str] = []


def post(k: int) -> None:
    if k > tree.length:
        return
    post(2 * k)
    post(2 * k + 1)
    out.append(tree[k])  # tree[k] を出力する
    print(json.dumps([str(len(out)), str(k), tree[k], "　".join(out)], ensure_ascii=False))


post(1)
assert "　".join(out) == "a　b　×　c　d　−　+"  # 正解イと同じ
