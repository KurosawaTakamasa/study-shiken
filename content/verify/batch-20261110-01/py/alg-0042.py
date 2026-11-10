"""alg-0042：ランレングス圧縮。rle("AAABCCDDDD") を実行し、各選択肢と比べる。"""
from pseudo import Array, report

def rle(s):
    S = Array(list(s))           # 文字列の i 文字目（1から）を Array で扱う
    out = ""
    c = S[1]
    cnt = 1
    for i in range(2, S.length + 1):
        if S[i] == c:
            cnt += 1
        else:
            out = out + c + str(cnt)
            c = S[i]
            cnt = 1
    out = out + c + str(cnt)
    return out

got = rle("AAABCCDDDD")
print("rle(AAABCCDDDD) =", got)
print("境界 A:", rle("A"), " AAAA:", rle("AAAA"), " ABAB:", rle("ABAB"), " AAAAAAAAAAAA:", rle("A" * 12))

OPTIONS = {"ア": "A3B1C2D4", "イ": "3A1B2C4D", "ウ": "A3B1C2", "エ": "A3BC2D4"}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    notes[mark] = f"{v} は実行結果 {got} と{'一致' if v == got else '不一致'}"
    if v == got:
        correct.append(mark)
notes["イ"] += "（個数と文字の順が逆）"
notes["ウ"] += "（最後の連の D4 は繰返しの後の out ← out + c + str(cnt) で付く）"
notes["エ"] += "（個数1でも str(1) が付く）"
report(correct, notes)
