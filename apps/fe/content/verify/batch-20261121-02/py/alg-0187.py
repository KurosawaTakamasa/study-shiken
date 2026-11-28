# alg-0187：補助のスタックで箱を積み直す sortBoxes。空欄 a（戻す条件）と b（moves）
from pseudo import Array, report
import itertools

def sort_boxes(src_list, cond):
    src = Array(src_list)
    tmp = Array([])
    moves = 0
    guard = 0
    while src.length > 0:
        x = src[src.length]
        src.remove_last()
        while tmp.length > 0 and cond(tmp[tmp.length], x):
            src.append(tmp[tmp.length])
            tmp.remove_last()
            moves += 1
            guard += 1
            if guard > 100000:
                raise RuntimeError("終わらない")
        tmp.append(x)
    return tmp.to_list(), moves

def minimal_moves(src_list):
    # 図の(2)の「必要な個数だけ」：tmp を下から軽い順（同じ重さは続けばよい＝広義の昇順）に保つのに
    # 必要なのは，x より重い箱だけを戻すこと。その回数を，手順どおりに数える
    src, tmp, moves = list(src_list), [], 0
    while src:
        x = src.pop()
        while tmp and tmp[-1] > x:
            src.append(tmp.pop()); moves += 1
        tmp.append(x)
    return moves

LT = lambda t, x: t < x
GT = lambda t, x: t > x
GE = lambda t, x: t >= x
OPTIONS = {"ア": (LT, 4), "イ": (LT, 5), "ウ": (GT, 4), "エ": (GT, 5), "オ": (GE, 4), "カ": (GE, 5)}
TESTS = [[30, 10, 40, 10, 20], [1], [5, 5, 5], [3, 2, 1], [1, 2, 3]] + [list(p) for p in itertools.permutations([1, 2, 2, 3])]

correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    try:
        res = [sort_boxes(t, cond) for t in TESTS]
        sorted_ok = all(r[0] == sorted(t) for r, t in zip(res, TESTS))
        minimal_ok = all(r[1] == minimal_moves(t) for r, t in zip(res, TESTS))
        out = sort_boxes([30, 10, 40, 10, 20], cond)
        ok = sorted_ok and minimal_ok and out[1] == b
        notes[mark] = f"例の出力 tmp={out[0]} moves={out[1]}，昇順={sorted_ok}，戻す回数が必要な分だけ={minimal_ok}，b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
