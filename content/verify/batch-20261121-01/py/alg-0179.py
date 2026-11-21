# alg-0179：値で渡す引数。仮引数の書換えが呼出し元に影響しないことを Python の int で再現する。
from pseudo import report

def addBonus(score):
    score = score + 5
    if score > 100:
        score = 100
    return score

def main():
    a = 62; b = 98
    addBonus(a)            # 戻り値は使わない。a は変わらない
    b = addBonus(b)
    c = addBonus(a)
    return [a, b, c]

out = main()
# 境界の確認：95 → 100、96 → 100、10 → 15
assert addBonus(95) == 100 and addBonus(96) == 100 and addBonus(10) == 15
OPTIONS = {"ア": [62, 98, 67], "イ": [62, 103, 67], "ウ": [62, 100, 67], "エ": [67, 100, 72], "オ": [72, 100, 72]}
correct, notes = [], {}
for m, exp in OPTIONS.items():
    ok = exp == out
    notes[m] = f"選択肢 {exp}／実行結果 {out}：" + ("一致" if ok else "不一致")
    if ok:
        correct.append(m)
notes["ア"] += "（b に戻り値を代入することを見落とした）"
notes["イ"] += "（100 の上限を忘れた）"
notes["エ"] += "（参照渡しと考え a が 67 になると誤った）"
report(correct, notes)
