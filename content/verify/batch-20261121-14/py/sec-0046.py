# sec-0046：特権IDの貸出しルール違反。表1を書き写し、図1の各ルールを関数で判定する。
from pseudo import report

def t(s):
    h, m = s.split(":"); return int(h) * 60 + int(m)

# 項番 → (申請者, 承認者, 承認時刻, 予定開始, 予定終了, 実開始, 実終了, PW変更)
REC = {
    "(一)": ("D", "B", "9:10", "10:00", "12:00", "10:05", "11:40", True),
    "(二)": ("C", "C", "13:00", "13:30", "15:00", "13:40", "14:50", True),
    "(三)": ("E", "B", "10:30", "10:00", "12:00", "10:10", "11:30", True),
    "(四)": ("D", "C", "14:00", "15:00", "17:00", "15:10", "17:45", True),
    "(五)": ("C", "B", "9:00", "9:30", "11:00", "9:40", "10:50", True),
}
APPROVERS = {"B", "C"}   # 課長 B氏・課長代理 C氏

def violations(r):
    ap, apr, at, ps, pe, us, ue, pw = r
    v = []
    if apr not in APPROVERS: v.append("承認者が課長・課長代理でない")
    if ap == apr: v.append("本人が自分の申請を承認")
    if t(us) < t(at): v.append("承認前に利用開始")
    if not (t(ps) <= t(us) <= t(pe)) or not (t(ps) <= t(ue) <= t(pe)): v.append("利用時間が予定の範囲外")
    if not pw: v.append("パスワード未変更")
    return v

res = {k: violations(r) for k, r in REC.items()}
bad = [k for k, v in res.items() if v]
OPTIONS = {"ア": ["(二)", "(三)"], "イ": ["(二)", "(三)", "(四)"], "ウ": ["(二)", "(三)", "(四)", "(五)"],
           "エ": ["(二)", "(四)"], "オ": ["(三)", "(四)"], "カ": ["(三)", "(四)", "(五)"]}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == bad
    notes[mark] = f"選択肢 {s}／違反 {bad}（{res}） → {'一致' if ok else '不一致'}"
    if ok: correct.append(mark)
report(correct, notes)
