# alg-0222：k 番目に小さい値の選択（クイックセレクト）。partition は問題文の説明どおり（安定な分割）に作る。
from pseudo import Array, report

def make(variant):
    def select(values, k):
        data = Array(values)
        calls = 0
        def partition(lo, hi):
            pv = data[hi]
            seg = [data[i] for i in range(lo, hi + 1)]
            small = [x for x in seg if x < pv]; big = [x for x in seg if x > pv]
            new = small + [pv] + big
            for off, x in enumerate(new):
                data[lo + off] = x
            return lo + len(small)
        lo, hi = 1, data.length
        steps = 0
        while lo < hi:
            steps += 1
            if steps > 1000:
                raise RuntimeError("終わらない")
            p = partition(lo, hi); calls += 1
            if p == k:
                return calls, data[p]
            elif k < p:
                hi = p - 1 if variant != "ア" else hi
                if variant == "ア":
                    lo = p + 1
            else:
                if variant == "ア":
                    hi = p - 1
                elif variant == "エ":
                    k = k - p; lo = p + 1
                else:
                    lo = p + 1
        return calls, data[lo]
    return select

EX = [6, 9, 1, 7, 2, 4, 8, 5]
OPTIONS = {"ア": (3, 1), "イ": (3, 7), "ウ": (5, 7), "エ": (3, 6)}
correct, notes = [], {}
for mark, (cc, cv) in OPTIONS.items():
    f = make(mark)
    try:
        calls, val = f(EX, 6)
        all_k = []
        for k in range(1, len(EX) + 1):
            try:
                all_k.append(f(EX, k)[1])
            except Exception as e:
                all_k.append(f"エラー:{type(e).__name__}")
        right = all_k == sorted(EX)
        ok = right and (calls, val) == (cc, cv)
        notes[mark] = f"select(6): partition {calls} 回，戻り値 {val}（選択肢 c={cc} 回，{cv}）。k=1〜8 の結果 {all_k}，全て正しいか：{right}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
