# alg-0182：引用符の中のコンマを数えない項目数。空欄 a に各条件を入れて実行する。
from pseudo import report

def count_fields(line, cond):
    count = 1; in_quote = False
    for i in range(1, len(line) + 1):
        c = line[i - 1]
        if c == "'":
            in_quote = not in_quote
        elif cond(c, in_quote):
            count += 1
    return count

LINE = "1001,'鈴木,一郎',東京都,'港区1-2,3階',会員"
C1 = lambda c, q: c == ","
C2 = lambda c, q: (c == ",") and (not q)
C3 = lambda c, q: (c == ",") and q
OPTIONS = {"ア": (C1, 5), "イ": (C2, 5), "ウ": (C2, 4), "エ": (C2, 2), "オ": (C1, 7), "カ": (C3, 3)}
CASES = [("a", 1), ("a,b", 2), ("'a,b'", 1), ("'x,y',z", 2), (",", 2), (LINE, 5)]
correct, notes = [], {}
for m, (cond, b) in OPTIONS.items():
    got = [count_fields(s, cond) for s, _ in CASES]
    val = count_fields(LINE, cond)
    ok = got == [e for _, e in CASES] and val == b
    notes[m] = f"試した入力の結果 {got}（期待 {[e for _, e in CASES]}）、問題の行 → {val}、b の選択肢 {b}"
    if ok:
        correct.append(m)
report(correct, notes)
