# alg-0214：replaceWord の空欄 a に各選択肢を入れて実行。問題文の例 "abcab"→"ZcZ" と、重ならない置換の素朴な実装に
# 全入力で一致し、b が問題文の呼出しの戻り値と一致するものを選ぶ。
import itertools
from pseudo import Array, report


def substr(s, i, k):
    # 文字列の位置は1から。Array を使って範囲の外の位置を使ったらエラーにする
    chars = Array(list(s))
    out = ""
    for p in range(i, min(i + k - 1, chars.length) + 1):
        out += chars[p]
    return out


def replaceWord(text, frm, to, step):
    result = ""
    n, m, i = len(text), len(frm), 1
    guard = 0
    while i <= n:
        guard += 1
        if guard > 10000:
            raise RuntimeError("終わらない繰返し")
        if i + m - 1 <= n and substr(text, i, m) == frm:
            result = result + to
            i = step(i, m)
        else:
            result = result + substr(text, i, 1)
            i = i + 1
    return result


def brute(text, frm, to):
    return text.replace(frm, to)  # Python の replace は左から重ならないように置き換える


S1 = lambda i, m: i + 1
SM = lambda i, m: i + m
OPTIONS = {"ア": (S1, "x===y====z"), "イ": (SM, "x==y==z"), "ウ": (SM, "x=y=z"), "エ": (SM, "x==y=="), "オ": (S1, "x=y=z")}
CASES = [("abcab", "ab", "Z")] + [("".join(t), f, "Z") for n in range(0, 6) for t in itertools.product("ab", repeat=n) for f in ("a", "ab", "aa", "aba")]

correct, notes = [], {}
for mark, (step, b) in OPTIONS.items():
    try:
        got = replaceWord("x===y====z", "==", "=", step)
        bad = next((c for c in CASES if replaceWord(*c, step) != brute(*c)), None)
        ok = bad is None and got == b
        notes[mark] = f"例の戻り値 {got!r}／選択肢 b {b!r}、" + ("全入力で正しい" if bad is None else f"反例 {bad}: {replaceWord(*bad, step)!r} ≠ {brute(*bad)!r}")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
