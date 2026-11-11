# alg-0146：後退の記号 "#" を含む入力の処理
from pseudo import Array, report

def edit(s, a):
    n = len(s)
    t = Array.of_length(n)
    w = 0
    for i in range(1, n + 1):
        c = s[i - 1]          # s の i 文字目（Python の文字列は0からなので -1）
        if c == "#":
            if a(w):
                w -= 1
        else:
            w += 1
            t[w] = c
    return "".join(t[k] for k in range(1, w + 1))

def ref(s):  # 問題文の説明どおりの参照実装
    out = []
    for c in s:
        if c == "#":
            if out: out.pop()
        else: out.append(c)
    return "".join(out)

A = {"w > 0": lambda w: w > 0, "w > 1": lambda w: w > 1, "w ≧ 0": lambda w: w >= 0}
OPTIONS = {"ア": ("w > 0", "ace"), "イ": ("w > 0", "ce"), "ウ": ("w > 1", "ace"), "エ": ("w > 1", "ce"), "オ": ("w ≧ 0", "ce")}
TESTS = ["ab#c", "ab###cd#e", "#", "a#", "##a", "a#b#", "abc", "a##b", ""]
correct, notes = [], {}
for m, (an, b) in OPTIONS.items():
    try:
        res = {s: edit(s, A[an]) for s in TESTS}
        bad = [s for s in TESTS if res[s] != ref(s)]
        out = res["ab###cd#e"]
        ok = not bad and out == b
        notes[m] = f"a={an}：誤った入力 {bad}、edit(\"ab###cd#e\") の出力 {out!r}、b={b!r}"
    except Exception as e:
        ok, notes[m] = False, f"a={an}：実行時エラー {e}"
    if ok: correct.append(m)
report(correct, notes)
