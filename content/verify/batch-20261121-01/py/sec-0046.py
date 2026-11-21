# sec-0046：特権IDの貸出しルールの違反。図1のルールを関数にし、表1の各記録を判定する。
from pseudo import report

def t(s):
    h, m = s.split(":"); return int(h) * 60 + int(m)

APPROVERS = {"B氏", "C氏"}       # 課長 B氏・課長代理 C氏
# 表1：項番 → (申請者, 承認者, 承認の時刻, 予定 開始・終了, 実際 開始・終了, パスワード変更)
REC = {
    "(一)": ("D氏", "B氏", "9:10", "10:00", "12:00", "10:05", "11:40", True),
    "(二)": ("C氏", "C氏", "13:00", "13:30", "15:00", "13:40", "14:50", True),
    "(三)": ("E氏", "B氏", "10:30", "10:00", "12:00", "10:10", "11:30", True),
    "(四)": ("D氏", "C氏", "14:00", "15:00", "17:00", "15:10", "17:45", True),
    "(五)": ("C氏", "B氏", "9:00", "9:30", "11:00", "9:40", "10:50", True),
}

def violations(r):
    app, apv, at, ps, pe, us, ue, pw = r
    v = []
    if apv not in APPROVERS: v.append("承認者が課長・課長代理でない")
    if app == apv: v.append("本人が自分の申請を承認")
    if t(us) < t(at): v.append("承認前に利用開始")
    if not (t(ps) <= t(us) <= t(pe)): v.append("開始が予定時間外")
    if not (t(ps) <= t(ue) <= t(pe)): v.append("終了が予定時間外")
    if not pw: v.append("パスワード未変更")
    return v

res = {k: violations(r) for k, r in REC.items()}
bad = [k for k, v in res.items() if v]
OPTIONS = {"ア": ["(二)", "(三)"], "イ": ["(二)", "(三)", "(四)"], "ウ": ["(二)", "(三)", "(四)", "(五)"],
           "エ": ["(二)", "(四)"], "オ": ["(三)", "(四)"], "カ": ["(三)", "(四)", "(五)"]}
correct, notes = [], {}
for m, s in OPTIONS.items():
    ok = s == bad
    notes[m] = f"{s}：" + ("一致" if ok else f"不一致（違反は {bad}。理由 {res}）")
    if ok:
        correct.append(m)
report(correct, notes)
