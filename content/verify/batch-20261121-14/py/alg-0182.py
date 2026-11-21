# alg-0182：引用符の中のコンマを区切りとみなさない項目数。空欄 a の条件を入れて実行し、
# 例の行と境界の入力で正しい項目数になるか、例の戻り値が選択肢の b と一致するかを確かめる。
from pseudo import report

def countFields(line, cond):
    count = 1; inQuote = False
    for i in range(1, len(line) + 1):
        c = line[i - 1]
        if c == "'":
            inQuote = not inQuote
        elif cond(c, inQuote):
            count += 1
    return count

C1 = lambda c, q: c == ","
C2 = lambda c, q: (c == ",") and q
C3 = lambda c, q: (c == ",") and (not q)
LINE = "1001,'鈴木,一郎',東京都,'港区1-2,3階',会員"
CASES = [(LINE, 5), ("a", 1), (",", 2), ("'a,b'", 1), ("a,'b,c,d',e", 3)]
OPTIONS = {"ア": (C1, 5), "イ": (C1, 7), "ウ": (C2, 3), "エ": (C3, 2), "オ": (C3, 4), "カ": (C3, 5)}
correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    got = [countFields(s, cond) for s, _ in CASES]
    okcases = got == [e for _, e in CASES]
    ok = okcases and got[0] == b
    notes[mark] = f"結果 {got}（期待 {[e for _, e in CASES]}）／例の戻り値 {got[0]}、選択肢の b={b} → {'一致' if ok else '不一致'}"
    if ok: correct.append(mark)
report(correct, notes)
