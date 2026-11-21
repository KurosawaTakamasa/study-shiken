# alg-0179：値で渡す引数。addBonus の中で score を変えても呼出し元の a は変わらない。
from pseudo import report

def addBonus(score):
    score = score + 5
    if score > 100:
        score = 100
    return score

def main():
    a = 62; b = 98
    addBonus(a)            # 戻り値は使わない。a は 62 のまま
    b = addBonus(b)
    c = addBonus(a)
    return [a, b, c]

out = main()
OPTIONS = {"ア": [62, 98, 67], "イ": [62, 103, 67], "ウ": [67, 100, 72], "エ": [72, 100, 72], "オ": [62, 100, 67]}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = out == exp
    notes[mark] = f"選択肢 {exp}／実行結果 {out} → {'一致' if ok else '不一致'}"
    if ok: correct.append(mark)
report(correct, notes)
