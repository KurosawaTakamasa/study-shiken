"""sec-0024 の検証：図1のルールで削除すべき管理者アカウントの組合せを選ぶ。"""
from pseudo import report

ACCOUNTS = {
    "(一)": dict(kind="employee", dept="情報システム部", operating=True, retired=False, vendor_done=False),
    "(二)": dict(kind="employee", dept="営業部", operating=False, retired=False, vendor_done=False),   # 4月に担当から外れた
    "(三)": dict(kind="vendor", dept=None, operating=False, retired=False, vendor_done=True),          # 昨年9月に作業終了
    "(四)": dict(kind="employee", dept="情報システム部", operating=True, retired=False, vendor_done=False),  # 今月から担当
    "(五)": dict(kind="employee", dept="情報システム部", operating=False, retired=True, vendor_done=False),  # 先月退職
}

def should_delete(a):
    if a["kind"] == "vendor":
        return a["vendor_done"]                     # 図1-2「作業が終了した委託先」
    if a["retired"] or not a["operating"]:          # 図1-2「担当から外れた／退職した」
        return True
    return a["dept"] != "情報システム部"             # 図1-1 割り当ての対象外

OPTIONS = {"ア": ["(一)", "(二)", "(三)", "(五)"], "イ": ["(二)", "(三)"], "ウ": ["(二)", "(三)", "(四)", "(五)"],
           "エ": ["(二)", "(三)", "(五)"], "オ": ["(二)", "(五)"], "カ": ["(三)", "(五)"]}
dele = sorted(k for k, a in ACCOUNTS.items() if should_delete(a))
print("削除すべき:", dele)
correct = [m for m, s in OPTIONS.items() if sorted(s) == dele]
notes = {m: ("条件を満たす" if sorted(s) == dele else f"削除対象 {dele} と不一致（{s}）") for m, s in OPTIONS.items()}
report(correct, notes)
