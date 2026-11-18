# sec-0044：振込先の口座の変更依頼（ビジネスメール詐欺）への対応が図1のルールに従っているか
# 表1の各対応を「確認に使った連絡先」「確認の結果」「振り込んだか」に書き写し，図1の各ルールを関数で判定する。
from pseudo import report

# (項番, 確認に使った手段, 確認できたか（本物と確かめられた: True／偽と判明: False／確認できず: None）, 振り込んだか)
CASES = [
    ("(一)", "依頼メールの署名の電話番号", True, True),
    ("(二)", "依頼メールへの返信", True, True),
    ("(三)", "台帳の電話番号に経理部から電話", True, True),
    ("(四)", "台帳の電話番号に経理部から電話", False, False),
    ("(五)", "台帳の電話番号に経理部から電話", None, True),   # 誰も出なかった
]

def valid_confirmation(method, result):
    """図1の2つ目：台帳に登録した電話番号に経理部から電話して確かめたときだけ，正しい確認とみなす。
    依頼のメールや電話で伝えられた番号・アドレスを使った確認は確認にならない。"""
    return method == "台帳の電話番号に経理部から電話" and result is True

def follows_rule(method, result, paid):
    """図1の1つ目・3つ目：正しく確認できた場合以外は，変更後の口座に振り込まない。"""
    if paid:
        return valid_confirmation(method, result)
    return True   # 振り込んでいなければ，ルールに反していない

result = [no for no, m, r, p in CASES if follows_rule(m, r, p)]
print("ルールに従っている対応：", result)

OPTIONS = {
    "ア": ["(一)", "(二)", "(三)", "(四)"],
    "イ": ["(一)", "(三)", "(四)"],
    "ウ": ["(二)", "(三)", "(四)"],
    "エ": ["(三)", "(四)"],
    "オ": ["(三)", "(四)", "(五)"],
    "カ": ["(四)"],
}
correct, notes = [], {}
for mark, sel in OPTIONS.items():
    ok = sel == result
    extra = [x for x in sel if x not in result]
    miss = [x for x in result if x not in sel]
    notes[mark] = "一致" if ok else f"ルール違反を含む {extra}／足りない {miss}"
    if ok:
        correct.append(mark)
for k in notes: print(k, notes[k])
report(correct, notes)
