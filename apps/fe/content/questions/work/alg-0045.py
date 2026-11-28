# alg-0045（平均値以上の要素の個数）のトレース表を作る確かめのプログラム。
# countAtLeastAvg({4, 9, 5, 6, 2}) を動かし、1つ目の繰返し（合計）・avg の計算・2つ目の繰返し（数える）の
# それぞれの時点の i・data[i]・s・avg・cnt を1行の JSON の配列で print する。
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div


def row(stage: str, i: str, d: str, s: int, avg, cnt: int) -> None:
    print(json.dumps([stage, i, d, str(s), "－" if avg is None else str(avg), str(cnt)], ensure_ascii=False))


def countAtLeastAvg(data: Array) -> int:
    s = 0
    cnt = 0
    avg = None  # まだ求めていない
    for i in range(1, data.length + 1):
        s = s + data[i]
        row("合計", str(i), str(data[i]), s, avg, cnt)
    avg = div(s, data.length)
    row("平均", "－", "－", s, avg, cnt)
    for i in range(1, data.length + 1):
        if data[i] >= avg:
            cnt = cnt + 1
        row("数える", str(i), str(data[i]), s, avg, cnt)
    return cnt


assert countAtLeastAvg(Array([4, 9, 5, 6, 2])) == 3  # 正解イ
