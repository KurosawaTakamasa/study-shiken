# sns-0185 の検証：左に回すと一致するずらし幅。空欄 s[{{}}] に入る式を、選択肢ごとに全部動かして確かめる。
# 配列は要素番号 1 から使うため、先頭に None を置く。範囲外の要素番号はエラー扱い（不一致）。
import json
import itertools

texts = ["(i + k − 1) mod n + 1", "(i + k) mod n", "(i + k) mod n + 1", "(i − k + n − 1) mod n + 1"]
exprs = [
    lambda i, k, n: (i + k - 1) % n + 1,
    lambda i, k, n: (i + k) % n,
    lambda i, k, n: (i + k) % n + 1,
    lambda i, k, n: (i - k + n - 1) % n + 1,
]


def f(s, t, idx):
    n = len(s) - 1
    for k in range(0, n):
        c = 0
        for i in range(1, n + 1):
            j = idx(i, k, n)
            if j < 1 or j > n:
                raise IndexError("要素番号が範囲外: %d" % j)
            if s[j] == t[i]:
                c = c + 1
        if c == n:
            return k
    return -1


def expected(s, t):
    # 問題文の定義：s を左に k 文字回す（先頭 k 文字を末尾へ）と t に一致する最小の k。なければ −1。
    n = len(s)
    for k in range(n):
        if s[k:] + s[:k] == t:
            return k
    return -1


cases = [("abcde", "cdeab"), ("abcde", "abcde"), ("abcde", "eabcd"), ("abcde", "bcdea"),
         ("a", "a"), ("ab", "ba"), ("abab", "baba"), ("aaa", "aaa"), ("abc", "acb"), ("abcd", "dcba"),
         ("abcabc", "cabcab")]
for s in ["abc", "aab", "abcd"]:
    for p in set(itertools.permutations(s)):
        cases.append((s, "".join(p)))

options = []
for ch, text, ex in zip(["ア", "イ", "ウ", "エ"], texts, exprs):
    ok = True
    for s, t in cases:
        try:
            r = f([None] + list(s), [None] + list(t), ex)
        except IndexError:
            ok = False
            break
        if r != expected(s, t):
            ok = False
            break
    options.append({"choice": ch, "text": text, "matches": ok})
hits = [o for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0185", "language": "python",
                  "computed": hits[0]["text"] if len(hits) == 1 else "",
                  "answer": hits[0]["choice"] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
