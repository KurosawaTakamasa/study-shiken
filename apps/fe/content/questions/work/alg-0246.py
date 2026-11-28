"""
alg-0246（文字の種類（英字・数字・記号）が変わる位置で区切った部分の数）のトレース表を作るプログラム。
空欄 a，b に正解（k ≠ prev，0）を入れて，手続 countParts を countParts("12AB-3-C45") として動かし，
for の繰返しの1回ごとに，i・調べた文字・k・調べる前の prev・新しい部分か・parts・digitParts を，
トレース表の1行として出力します。
あわせて，誤りの選択肢の値がよくある間違いから来ること，正解の組合せが一つだけであることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def kind(c):
    """文字の種類：英大文字は 1，数字は 2，それ以外（記号）は 3"""
    if "A" <= c <= "Z":
        return 1
    if "0" <= c <= "9":
        return 2
    return 3


COND = {
    "k ≠ prev": lambda k, prev: k != prev,
    "(k ≠ prev) and (k ≠ 3)": lambda k, prev: k != prev and k != 3,
}
INIT = {
    "0": lambda s: 0,
    "kind(str の 1 文字目の文字)": lambda s: kind(s[0]),
}


def count_parts(s, a="k ≠ prev", b="0", trace=False):
    parts = 0
    digit_parts = 0
    prev = INIT[b](s)
    for i in range(1, len(s) + 1):
        c = s[i - 1]  # str の i 文字目の文字（1 文字目から数える）
        k = kind(c)
        before = prev
        new = COND[a](k, prev)
        if new:
            parts += 1
            if k == 2:
                digit_parts += 1
        prev = k
        if trace:
            emit([i, c, k, before, "○" if new else "", parts, digit_parts])
    return parts, digit_parts


def brute(s):
    """種類が同じ文字が続く部分に分けて数える（確かめ用）"""
    groups = []
    for c in s:
        if groups and kind(groups[-1][-1]) == kind(c):
            groups[-1] += c
        else:
            groups.append(c)
    return len(groups), sum(1 for g in groups if kind(g[0]) == 2)


S = "12AB-3-C45"
CORRECT = count_parts(S, trace=True)
assert CORRECT == (7, 3) == brute(S)
for t in ["AB12-C3", "A", "--", "9Z9Z", "A-B--C", "123"]:
    assert count_parts(t) == brute(t), t


def fmt(r):
    return f"{r[0]}，{r[1]}"


CHOICES = {
    "ア": ("k ≠ prev", "kind(str の 1 文字目の文字)", "6，2"),
    "イ": ("k ≠ prev", "0", "7，3"),
    "ウ": ("k ≠ prev", "0", "3，1"),
    "エ": ("(k ≠ prev) and (k ≠ 3)", "0", "5，3"),
    "オ": ("(k ≠ prev) and (k ≠ 3)", "kind(str の 1 文字目の文字)", "4，2"),
}
# ア・オ：先頭の文字の種類を prev に入れると，先頭の部分を数え忘れる
assert fmt(count_parts(S, b="kind(str の 1 文字目の文字)")) == CHOICES["ア"][2]
# エ・オ：記号の部分を数えない
assert fmt(count_parts(S, a="(k ≠ prev) and (k ≠ 3)")) == CHOICES["エ"][2]
assert fmt(count_parts(S, a="(k ≠ prev) and (k ≠ 3)", b="kind(str の 1 文字目の文字)")) == CHOICES["オ"][2]
# ウ：同じ種類が離れて現れたものを一つに数える（種類の数）
assert fmt((len({kind(c) for c in S}), 1)) == CHOICES["ウ"][2]
# 空欄 a・b の組合せが正しいのはイとウだけで，c まで正しいのはイだけ
ok = [k for k, (a, b, c) in CHOICES.items() if all(count_parts(t, a, b) == brute(t) for t in [S, "AB12-C3", "9Z"]) and c == fmt(CORRECT)]
assert ok == ["イ"], ok
