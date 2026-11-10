"""sec-0019 の検証：図1の報告ルールに違反している行動の組合せを選ぶ。"""
from pseudo import report

FOUND = 14 * 60   # 本文「14時に…気付いた」（分）
ACTIONS = {
    # (一) 第一報の前に営業部全員のチャットで知らせた → ルール3（窓口・上司以外に伝えない）違反
    "(一)": dict(told=["営業部の全員"], first_report_min=None, items=None, by_instruction=False),
    # (二) 日時・氏名・何が起きたか・影響（送信先・ファイル名）、件数は確認中 → ルール2を満たす
    "(二)": dict(told=["窓口"], first_report_min=None, items={"日時", "発見者", "事象", "影響"}, by_instruction=False),
    # (三) 第一報が16時 → 120分後でルール1（30分以内）違反
    "(三)": dict(told=["窓口"], first_report_min=16 * 60, items=None, by_instruction=False),
    # (四) 窓口の指示を受けて送信先に削除依頼 → ルール3の「指示があるまで」の後なので違反ではない
    "(四)": dict(told=["送信先"], first_report_min=None, items=None, by_instruction=True),
}
ALLOWED = {"窓口", "上司"}

def violates(a):
    if a["first_report_min"] is not None and a["first_report_min"] - FOUND > 30:   # ルール1
        return True
    if a["items"] is not None and not {"日時", "発見者", "事象", "影響"} <= a["items"]:  # ルール2
        return True
    if not a["by_instruction"] and any(t not in ALLOWED for t in a["told"]):      # ルール3
        return True
    return False

OPTIONS = {"ア": ["(一)"], "イ": ["(一)", "(二)"], "ウ": ["(一)", "(三)"],
           "エ": ["(二)", "(三)"], "オ": ["(三)"], "カ": ["(三)", "(四)"]}
viol = sorted(k for k, a in ACTIONS.items() if violates(a))
print("違反:", viol)
correct = [m for m, s in OPTIONS.items() if sorted(s) == viol]
notes = {m: ("条件を満たす" if sorted(s) == viol else f"違反の集合 {viol} と不一致（{s}）") for m, s in OPTIONS.items()}
report(correct, notes)
