# alg-0214：replaceWord の空欄 a に各選択肢を入れて実行し、b は例の戻り値と比べる
import itertools
from pseudo import report

def substr(s, i, k):            # i 文字目（1から）から k 文字
    if i < 1:
        raise IndexError("位置が範囲外")
    return s[i - 1:i - 1 + k]

def replaceWord(text, frm, to, step):
    result = ""
    n, m, i = len(text), len(frm), 1
    while i <= n:
        if i + m - 1 <= n and substr(text, i, m) == frm:
            result = result + to
            i = step(i, m)
        else:
            result = result + substr(text, i, 1)
            i = i + 1
    return result

STEP = {"i+m": lambda i, m: i + m, "i+1": lambda i, m: i + 1}
# 参照解：Python の str.replace は左から重ならないように置き換える（問題文の定義と同じ）
TESTS = [("abcab", "ab", "Z"), ("x===y====z", "==", "="), ("aaaa", "aa", "b"), ("a", "a", ""), ("", "x", "y")]
for n in range(0, 6):
    for t in itertools.product("ab", repeat=n):
        for f in ["a", "ab", "aa", "aba"]:
            TESTS.append(("".join(t), f, "X"))
OPTIONS = {
    "ア": ("i+m", "x==y==z"), "イ": ("i+m", "x=y=z"), "ウ": ("i+m", "x==y=="),
    "エ": ("i+1", "x===y====z"), "オ": ("i+1", "x=y=z"),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [t for t in TESTS if replaceWord(*t, STEP[a]) != t[0].replace(t[1], t[2])]
    ex = replaceWord("x===y====z", "==", "=", STEP[a])
    ok = not bad and ex == b
    notes[mark] = f"a={a}：参照解と不一致 {len(bad)} 件（例 {bad[:1]}）、例の戻り値 {ex!r}、選択肢の b={b!r}"
    if ok:
        correct.append(mark)
report(correct, notes)
