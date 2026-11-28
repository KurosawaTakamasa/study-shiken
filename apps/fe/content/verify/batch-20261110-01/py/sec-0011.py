"""sec-0011 の検証：図1の方針に違反している権限付与案の組合せを選ぶ。"""
from pseudo import report

RANK = {"部長": 4, "課長": 3, "主任": 2, "担当者": 1}   # リード文「上位から順に，部長，課長，主任，担当者」
# 表1：(利用者の役職, 申請, 承認, 支払処理)
PLAN = {
    "(一)": ("課長", True, True, False),
    "(二)": ("担当者", True, False, True),
    "(三)": ("課長", True, True, True),
    "(四)": ("主任", True, True, False),
    "(五)": ("担当者", True, False, False),
}

def violates(p):
    role, apply_, approve, pay = p
    if pay and approve:                       # 方針1
        return True
    if approve and RANK[role] < RANK["課長"]:   # 方針2「課長以上」
        return True
    if not apply_:                            # 方針3
        return True
    return False

OPTIONS = {"ア": ["(一)", "(三)"], "イ": ["(一)", "(三)", "(四)"], "ウ": ["(一)", "(四)"],
           "エ": ["(二)", "(三)"], "オ": ["(三)", "(四)"], "カ": ["(三)", "(五)"]}
viol = sorted(k for k, p in PLAN.items() if violates(p))
print("違反:", viol)
correct = [m for m, s in OPTIONS.items() if sorted(s) == viol]
notes = {m: ("条件を満たす" if sorted(s) == viol else f"違反の集合 {viol} と不一致（{s}）") for m, s in OPTIONS.items()}
report(correct, notes)
