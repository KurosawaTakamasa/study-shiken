# sns-0185（左に回すと一致するずらし幅）の検証。
# 擬似言語の関数 f を1行ずつ Python に書き直し、空欄に選択肢の式を1つずつ入れて動かす。
# 配列の要素番号は1から始まるので、Python の list の先頭に番兵（None）を置いて s[1]〜s[n] を使う。
import json
import itertools


class OutOfRange(Exception):
    pass


def get(arr, idx):
    # 範囲の外の要素番号（1未満・n超え）はエラーとして扱う
    if idx < 1 or idx >= len(arr):
        raise OutOfRange(idx)
    return arr[idx]


BLANKS = {
    "ア": ("(i + k − 1) mod n + 1", lambda i, k, n: (i + k - 1) % n + 1),
    "イ": ("(i + k) mod n", lambda i, k, n: (i + k) % n),
    "ウ": ("(i + k) mod n + 1", lambda i, k, n: (i + k) % n + 1),
    "エ": ("(i − k + n − 1) mod n + 1", lambda i, k, n: (i - k + n - 1) % n + 1),
}


def f(s, t, blank):
    n = len(s) - 1
    for k in range(0, n - 1 + 1):
        c = 0
        for i in range(1, n + 1):
            if get(s, blank(i, k, n)) == get(t, i):
                c = c + 1
        if c == n:
            return k
    return -1


def expected(s, t):
    # 問題文の定義どおり：先頭 k 文字を末尾へ移すと t に一致する最小の k（なければ −1）
    n = len(s)
    for k in range(n):
        if s[k:] + s[:k] == t:
            return k
    return -1


def to_arr(x):
    return [None] + list(x)


cases = [("abcde", "cdeab"), ("abcde", "abcde"), ("abcde", "eabcd"), ("abcde", "bcdea"),
         ("a", "a"), ("ab", "ba"), ("abab", "baba"), ("aaaa", "aaaa"), ("abc", "acb"),
         ("abcd", "dabc"), ("xyz", "zxy")]
# 網羅的な小さい入力も加える
for n in range(1, 5):
    for s in itertools.product("ab", repeat=n):
        for t in itertools.product("ab", repeat=n):
            cases.append(("".join(s), "".join(t)))

options = []
ok_list = []
for ch, (text, blank) in BLANKS.items():
    ok = True
    for s, t in cases:
        try:
            r = f(to_arr(s), to_arr(t), blank)
        except OutOfRange:
            ok = False
            break
        if r != expected(s, t):
            ok = False
            break
    options.append({"choice": ch, "text": text, "matches": ok})
    if ok:
        ok_list.append(ch)

answer = ok_list[0] if len(ok_list) == 1 else None
print(json.dumps({
    "questionId": "sns-0185",
    "language": "python",
    "computed": BLANKS[answer][0] if answer else "",
    "answer": answer,
    "options": options,
    "notes": "" if answer else "当てはまる選択肢が1つに決まらない",
}, ensure_ascii=False))
