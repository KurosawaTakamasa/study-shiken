"""sec-0010 の検証：図1の条項に違反している監査結果の組合せを選ぶ。"""
from pseudo import report

ITEMS = {
    # (一) 書面承認を得て D社に再委託 → 条項1を満たす
    "(一)": dict(subcontract=True, written_approval=True, ended_part_data_kept=False, other_purpose=False),
    # (二) 連絡せず E社に再委託 → 条項1違反
    "(二)": dict(subcontract=True, written_approval=False, ended_part_data_kept=False, other_purpose=False),
    # (三) 終了した臨時受付業務（委託業務の一部）の顧客情報を削除せず保管 → 条項3違反
    "(三)": dict(subcontract=False, written_approval=False, ended_part_data_kept=True, other_purpose=False),
    # (四) 取り決めた手順で対応記録を A社に送付 → どの条項にも当たらない
    "(四)": dict(subcontract=False, written_approval=False, ended_part_data_kept=False, other_purpose=False),
}

def violates(x, part_counts=True):
    if x["subcontract"] and not x["written_approval"]:   # 条項1
        return True
    if x["other_purpose"]:                                # 条項2
        return True
    if x["ended_part_data_kept"] and part_counts:          # 条項3「全部又は一部が終了したとき」
        return True
    return False

OPTIONS = {"ア": ["(一)", "(二)"], "イ": ["(一)", "(二)", "(三)"], "ウ": ["(二)", "(三)"],
           "エ": ["(二)", "(三)", "(四)"], "オ": ["(二)", "(四)"], "カ": ["(三)", "(四)"]}
viol = sorted(k for k, x in ITEMS.items() if violates(x))
# 別の読み：(三) の臨時受付業務が「委託業務の一部」でないと読む → 条項3の対象外
viol_alt = sorted(k for k, x in ITEMS.items() if violates(x, part_counts=False))
print("違反:", viol, " 別の読み:", viol_alt, "→", [m for m, s in OPTIONS.items() if sorted(s) == viol_alt])
correct = [m for m, s in OPTIONS.items() if sorted(s) == viol]
notes = {m: ("条件を満たす" if sorted(s) == viol else f"違反の集合 {viol} と不一致（{s}）") for m, s in OPTIONS.items()}
report(correct, notes)
