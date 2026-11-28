# alg-0101：出現回数の集計。空欄 a に 0 / 1 を入れて tally を実行し，説明の性質（counts[k] = 出現回数）と b を確かめる。
from collections import Counter
from pseudo import Array, report

def tally(words, a):
    keys, counts = Array([]), Array([])
    def indexOf(arr, w):
        for k in range(1, arr.length + 1):
            if arr[k] == w:
                return k
        return 0
    for i in range(1, words.length + 1):
        k = indexOf(keys, words[i])
        if k == 0:
            keys.append(words[i]); counts.append(a)
        else:
            counts[k] = counts[k] + 1
    return keys.to_list(), counts.to_list()

def prop_ok(words, a):
    ks, cs = tally(Array(words), a)
    c = Counter(words)
    return all(cs[i] == c[k] for i, k in enumerate(ks))

EX = ["red", "blue", "red", "green", "blue", "red"]
OTHERS = [[], ["x"], ["x", "x", "x"], ["a", "b", "c"]]
OPTIONS = {"ア": (0, [2, 1, 0]), "イ": (0, [3, 2, 1]), "ウ": (1, [1, 1, 1]), "エ": (1, [3, 2, 1])}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    _, got = tally(Array(EX), a)
    p = all(prop_ok(w, a) for w in [EX] + OTHERS)
    ok = p and got == b
    notes[m] = f"a={a} で実行した counts={got}（b は {b}）。説明の性質（どの words でも counts[k]=出現回数）を満たすか：{p}"
    if ok:
        correct.append(m)
report(correct, notes)
