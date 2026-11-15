# sns-0087 の検証：再帰の二分探索 bs の空欄に、選択肢の式を1つずつ入れて動かし、正しく探索できるかを確かめる。
import json, sys
sys.setrecursionlimit(10000)

class TooDeep(Exception):
    pass

def make_bs(choice):
    def bs(a, x, lo, hi, depth=0):
        if depth > 200:
            raise TooDeep()
        if lo > hi:
            return 0
        m = (lo + hi) // 2
        if not (1 <= m < len(a)):
            raise IndexError()
        if a[m] == x:
            return m
        elif a[m] < x:
            if choice == "ア":
                return bs(a, x, lo, m - 1, depth + 1)
            if choice == "イ":
                return bs(a, x, m, hi, depth + 1)
            if choice == "ウ":
                return bs(a, x, m + 1, hi, depth + 1)
            if choice == "エ":
                return bs(a, x, m + 1, hi - 1, depth + 1)
        else:
            return bs(a, x, lo, m - 1, depth + 1)
    return bs

arrays = [[], [5], [1, 3], [1, 3, 5], [2, 4, 6, 8], [1, 3, 5, 7, 9, 11, 13], [10, 20, 30, 40, 50, 60]]
def ok(choice):
    bs = make_bs(choice)
    for arr in arrays:
        a = [None] + arr
        cands = set(arr) | {v - 1 for v in arr} | {v + 1 for v in arr} | {0, 100}
        for x in cands:
            expect = arr.index(x) + 1 if x in arr else 0
            try:
                if bs(a, x, 1, len(arr)) != expect:
                    return False
            except Exception:
                return False
    return True

items = ["bs(a, x, lo, m − 1)", "bs(a, x, m, hi)", "bs(a, x, m + 1, hi)", "bs(a, x, m + 1, hi − 1)"]
kana = ["ア", "イ", "ウ", "エ"]
opts = [{"choice": k, "text": t, "matches": ok(k)} for k, t in zip(kana, items)]
m = [o["choice"] for o in opts if o["matches"]]
print(json.dumps({"questionId": "sns-0087", "language": "python", "computed": ", ".join(o["text"] for o in opts if o["matches"]),
                  "answer": m[0] if len(m) == 1 else None, "options": opts, "notes": ""}, ensure_ascii=False))
