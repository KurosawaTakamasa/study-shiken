# alg-0137：「?」を含むパターンに一致する単語の数え上げ
from pseudo import Array, report

def ch(s, i):  # s の i 文字目（1から）
    if i < 1 or i > len(s): raise IndexError(f"{i} 文字目は範囲の外")
    return s[i - 1]

def match(p, s, cond):
    if len(p) != len(s):
        return False
    for i in range(1, len(p) + 1):
        if cond(p, s, i):
            return False
    return True

def countMatch(p, words, cond):
    cnt = 0
    for k in range(1, words.length + 1):
        if match(p, words[k], cond) == True:
            cnt += 1
    return cnt

def ref(p, s):
    return len(p) == len(s) and all(a == "?" or a == b for a, b in zip(p, s))

A = {
    "or": lambda p, s, i: (ch(p, i) != "?") or (ch(p, i) != ch(s, i)),
    "and": lambda p, s, i: (ch(p, i) != "?") and (ch(p, i) != ch(s, i)),
}
OPTIONS = {"ア": ("or", 0), "イ": ("or", 4), "ウ": ("and", 5), "エ": ("and", 4), "オ": ("and", 6)}
WORDS = ["CAFE", "TAPE", "GAMES", "DATA", "SAFE", "AGE", "WAVE", "BAKED"]
print("一致する単語:", [w for w in WORDS if ref("?A?E", w)])
extra = [("ABC", "ABC"), ("A?C", "AXC"), ("???", "XYZ"), ("A", "B"), ("?", "Q"), ("AB", "ABC")]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        r = countMatch("?A?E", Array(WORDS), A[a])
        exok = all(match(p, s, A[a]) == ref(p, s) for p, s in extra)
        ok = exok and r == b
        notes[mark] = f"a={a}: 戻り値 {r}, 境界の例で match が正しい={exok}, b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー {e}"
    if ok:
        correct.append(mark)
report(correct, notes)
