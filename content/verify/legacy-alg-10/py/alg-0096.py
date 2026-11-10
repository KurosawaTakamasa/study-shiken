"""
alg-0096：文字列から特定の文字を除く
  関数 removeChar(s, c) は，s から c と等しい文字を全て取り除いた文字列を返す。
  例：removeChar("banana", "a") → "bnn"。空欄は r に代入する式（+ は文字列の連結）。

確かめ方：
  各選択肢を入れて実行し，問題文の例と境界の入力（空文字列，全部 c，c を含まない，1文字）で
  正しい答え（Python の replace で作る）と比べる。「s の i 文字目」は1から数える。
"""
from pseudo import report


def char_at(s, i):
    """s の i 文字目の文字（1から数える。範囲の外はエラー）"""
    if not (1 <= i <= len(s)):
        raise IndexError(f"{i} 文字目は範囲の外です")
    return s[i - 1]


def removeChar(s, c, blank):
    r = ""                                   # 文字列型: r ← ""
    for i in range(1, len(s) + 1):           # for (i を 1 から sの文字数 まで 1 ずつ増やす)
        if char_at(s, i) != c:               #   if (s の i 文字目の文字 が c と等しくない)
            r = blank(r, s, i, c)            #     r ← {{}}
    return r                                 # return r


OPTIONS = {
    "ア": lambda r, s, i, c: r + c,
    "イ": lambda r, s, i, c: char_at(s, i) + r,
    "ウ": lambda r, s, i, c: c + r,
    "エ": lambda r, s, i, c: r + char_at(s, i),
}

CASES = [("banana", "a"), ("", "a"), ("aaaa", "a"), ("hello", "z"), ("x", "x"), ("y", "x"), ("abcab", "b")]

correct, notes = [], {}
for mark, blank in OPTIONS.items():
    try:
        got = [removeChar(s, c, blank) for s, c in CASES]
        want = [s.replace(c, "") for s, c in CASES]
        ok = got == want
        notes[mark] = f"結果 {got}（期待 {want}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
