"""
alg-0154（指数探索：範囲を倍々に広げてから二分探索）のトレース表を作るプログラム。
expSearch(data, 41) を動かし，expSearch の while の繰返しの1回ごとと，binSearch の繰返しの1回ごとに，
トレース表の1行を JSON の配列で出力します。
あわせて，出力される値の並びが「11 9 10」になり，解答群の誤りの選択肢が，それぞれの誤り方
（lo を prev から始める，1 から始める，mid を切り上げる）で起きることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, div

DATA = [3, 7, 10, 14, 19, 23, 26, 30, 35, 41, 46, 52, 58]


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def bin_search(data, target, lo, hi, out, trace=False, round_up=False):
    while lo <= hi:
        mid = div(lo + hi + (1 if round_up else 0), 2)
        out.append(mid)
        before = (lo, hi)
        if data[mid] == target:
            if trace:
                emit(["binSearch", f"lo ＝ {lo}，hi ＝ {hi}", f"mid ＝ {mid}（出力）", f"data[{mid}] ＝ {data[mid]}", f"一致：{mid} を返す"])
            return mid
        elif data[mid] < target:
            lo = mid + 1
            act = f"lo ← {lo}"
        else:
            hi = mid - 1
            act = f"hi ← {hi}"
        if trace:
            sign = "<" if data[mid] < target else ">"
            emit(["binSearch", f"lo ＝ {before[0]}，hi ＝ {before[1]}", f"mid ＝ {mid}（出力）", f"data[{mid}] ＝ {data[mid]}", f"{data[mid]} {sign} {target}：{act}"])
    return -1


def exp_search(data, target, start="prev+1", trace=False, round_up=False):
    n = data.length
    prev = 0
    bound = 1
    while data[bound] < target:
        old = bound
        prev = bound
        bound = min(bound * 2, n)
        if trace:
            emit(["expSearch", f"bound ＝ {old}", f"data[{old}] ＝ {data[old]}", f"{data[old]} < {target}：真", f"prev ← {prev}，bound ← {bound}"])
    if trace:
        emit(["expSearch", f"bound ＝ {bound}", f"data[{bound}] ＝ {data[bound]}", f"{data[bound]} < {target}：偽", f"binSearch(data, {target}, {prev + 1}, {bound})"])
    lo = {"prev+1": prev + 1, "prev": prev, "1": 1}[start]
    out = []
    r = bin_search(data, target, lo, bound, out, trace=trace, round_up=round_up)
    return r, " ".join(str(v) for v in out)


assert exp_search(Array(DATA), 41, trace=True) == (10, "11 9 10")

# 誤りの選択肢の確かめ
assert exp_search(Array(DATA), 41, start="1")[1] == "7 10"  # 範囲を広げる処理を無視して，1 から二分探索した
assert exp_search(Array(DATA), 41, start="prev")[1] == "10"  # 探す範囲を prev から始めた
assert exp_search(Array(DATA), 41, round_up=True)[1] == "11 10"  # mid を切り上げで求めた
# bound を n に切り詰めずに 16 まで広げたと考えると，範囲は 9〜16 になり mid は 12 から始まる
assert div(9 + 16, 2) == 12

# 解答群：出力される値の並び。正解の選択肢だけが，正しいプログラムの出力と一致する
CHOICES = {"ア": "11 9 10", "イ": "7 10", "ウ": "10", "エ": "11 10", "オ": "12 10"}
assert [k for k, v in CHOICES.items() if v == exp_search(Array(DATA), 41)[1]] == ["ア"]
