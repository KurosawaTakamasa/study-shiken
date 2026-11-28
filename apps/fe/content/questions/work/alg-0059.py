"""
alg-0059（移動平均）のトレース表を作り、あわせて正解を確かめるプログラム。
movingAvg({2, 4, 9, 5, 1, 6}, 3) を、各選択肢の a（for の終わりの値）で動かし、
戻り値の要素数が4で2番目の要素が b と一致するものを正解とする（report で出力）。
トレース表は、正解（エ：a ＝ dataの要素数 − k + 1）で動かしたときの、
i ごとの区間・s・s ÷ k・result を、1行ずつ JSON の配列で出力する。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, report


def mv(data, k, upper, trace=False):
    res = Array()
    for i in range(1, upper(data, k) + 1):
        s = 0
        items = []
        for j in range(0, k):
            s += data[i + j]
            items.append(str(data[i + j]))
        res.append(s / k)
        if trace:
            print(json.dumps([str(i), ", ".join(items), str(s), f"{s / k:.1f}",
                              "{" + ", ".join(f"{v:.1f}" for v in res) + "}"], ensure_ascii=False))
    return res


ups = {"len": lambda d, k: d.length, "len-k": lambda d, k: d.length - k, "len-k+1": lambda d, k: d.length - k + 1}
ch = {"ア": ("len", "6.0"), "イ": ("len-k", "6.0"), "ウ": ("len-k+1", "5.0"), "エ": ("len-k+1", "6.0")}
ok = []
det = {}
for sym, (u, b) in ch.items():
    try:
        r = mv(Array([2, 4, 9, 5, 1, 6]), 3, ups[u])
        det[sym] = repr(r)
        if r.length == 4 and repr(float(r[2])) == b:
            ok.append(sym)
    except Exception as e:
        det[sym] = "エラー " + type(e).__name__

# 正解（エ）でトレース表を出力する
mv(Array([2, 4, 9, 5, 1, 6]), 3, ups["len-k+1"], trace=True)
report(ok, det)
