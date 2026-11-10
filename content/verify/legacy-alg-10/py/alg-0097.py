"""
alg-0097：最大値と2番目に大きい値を出力する手続 top2
  data[i] が first より大きいとき、first を更新する前に入れる処理（空欄）を選ぶ。
確かめ方：
  擬似言語を1行ずつ書き直し、空欄に各選択肢の処理を入れて実行する。
  正しい答え（並べ替えて大きいほうから2つ）と比べる。入力は、問題の条件（要素数2以上、同じ値なし）
  を満たす色々な並び：要素数2、昇順・降順、負の数、最大値が途中に来るもの、ランダムな並び。
  誤りの選択肢がたまたま正しくなる入力（昇順の並びなど）だけで判断しないよう、全部で確かめる。
"""
import itertools
import random
from pseudo import Array, report


def top2(data, blank):
    """○top2(整数型の配列: data)  blank は空欄の処理（first, second, data, i を受け取り新しい first, second を返す）"""
    if data[1] > data[2]:                  # if (data[1] > data[2])
        first = data[1]                    #   first ← data[1]
        second = data[2]                   #   second ← data[2]
    else:                                  # else
        first = data[2]                    #   first ← data[2]
        second = data[1]                   #   second ← data[1]
    for i in range(3, data.length + 1):    # for (i を 3 から dataの要素数 まで 1 ずつ増やす)
        if data[i] > first:                #   if (data[i] > first)
            first, second = blank(first, second, data, i)   # 空欄
            first = data[i]                #     first ← data[i]
        elif data[i] > second:             #   elseif (data[i] > second)
            second = data[i]               #     second ← data[i]
    return (first, second)                 # first と second をこの順に出力する


def opt_a(first, second, data, i):         # ア：data[i] ← first
    data[i] = first
    return first, second


def opt_i(first, second, data, i):         # イ：second ← data[i]
    return first, data[i]


def opt_u(first, second, data, i):         # ウ：first ← second
    return second, second


def opt_e(first, second, data, i):         # エ：second ← first
    return first, first


OPTIONS = {"ア": opt_a, "イ": opt_i, "ウ": opt_u, "エ": opt_e}

CASES = [
    [5, 3], [3, 5],                        # 要素数2
    [1, 2, 3, 4, 5],                       # 昇順（最大値が毎回更新される）
    [5, 4, 3, 2, 1],                       # 降順
    [3, 9, 1, 7, 4],                       # 最大値が途中
    [-5, -1, -9, -3],                      # 負の数
    [2, 1, 10],                            # 3番目で最大値が更新される
]
CASES += [list(p) for p in itertools.permutations([1, 2, 3, 4])]
rng = random.Random(97)
for _ in range(200):
    CASES.append(rng.sample(range(-50, 50), rng.randint(2, 8)))


def expected(values):
    s = sorted(values, reverse=True)
    return (s[0], s[1])


correct, notes = [], {}
for mark, blank in OPTIONS.items():
    try:
        bad = None
        for values in CASES:
            got = top2(Array(values), blank)
            if got != expected(values):
                bad = (values, got, expected(values))
                break
        ok = bad is None
        notes[mark] = (f"{len(CASES)} 通りすべて正しい（例：[1,2,3,4,5] → {top2(Array([1,2,3,4,5]), blank)}）"
                       if ok else f"誤り：入力 {bad[0]} で出力 {bad[1]}、正しくは {bad[2]}")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
