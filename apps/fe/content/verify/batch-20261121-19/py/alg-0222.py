# alg-0222：分割をくり返して k 番目に小さい値を探す（クイックセレクト）。
# partition は問題文の説明どおり（基準値 data[hi]、小さい値・基準値・大きい値の順、それぞれ元の順序を保つ）に作る。
# 空欄 a・b を当てはめて実行し、全ての k で正しい値を返すか、select(6) の呼出し回数と戻り値が c と一致するかを確かめる。
from itertools import permutations
from pseudo import Array, report

def run(values, k, a, b):
    data = Array(values)
    calls = [0]
    def partition(lo, hi):
        calls[0] += 1
        pivot = data[hi]
        seg = [data[i] for i in range(lo, hi + 1)]
        small = [v for v in seg if v < pivot]
        large = [v for v in seg if v > pivot]
        new = small + [pivot] + large
        for off, v in enumerate(new):
            data[lo + off] = v
        return lo + len(small)
    st = {"lo": 1, "hi": data.length, "k": k}
    guard = 0
    while st["lo"] < st["hi"]:
        guard += 1
        if guard > 100:
            raise RuntimeError("終わらない")
        p = partition(st["lo"], st["hi"])
        if p == st["k"]:
            return data[p], calls[0]
        elif st["k"] < p:
            a(st, p)
        else:
            b(st, p)
    return data[st["lo"]], calls[0]

def set_lo(st, p): st["lo"] = p + 1
def set_hi(st, p): st["hi"] = p - 1
def k_then_lo(st, p):
    st["k"] = st["k"] - p; st["lo"] = p + 1

OPTIONS = {
    "ア": (set_lo, set_hi, (3, 1)),
    "イ": (set_hi, set_lo, (3, 7)),
    "ウ": (set_hi, set_lo, (5, 7)),
    "エ": (set_hi, k_then_lo, (3, 6)),
}
DATA = [6, 9, 1, 7, 2, 4, 8, 5]
PERMS = [list(p) for n in range(1, 6) for p in permutations(range(1, n + 1))]
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        val, cnt = run(DATA, 6, a, b)
        def ok_one(vals, k):
            try:
                return run(vals, k, a, b)[0] == sorted(vals)[k - 1]
            except Exception:
                return False
        all_ok = all(ok_one(p, k) for p in PERMS for k in range(1, len(p) + 1)) and \
                 all(ok_one(DATA, k) for k in range(1, 9))
        ok = all_ok and (cnt, val) == c
        notes[mark] = f"select(6)：partition {cnt} 回、戻り値 {val}（選択肢 c={c}）／全ての k・全順列で正しい={all_ok}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
