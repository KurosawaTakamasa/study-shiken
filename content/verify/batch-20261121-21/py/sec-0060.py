# sec-0060：入退室・VPN・ファイル操作の記録の突き合わせ
from pseudo import report

def t(s): h, m = s.split(":"); return int(h) * 60 + int(m)

inside = [(t("08:52"), t("12:05")), (t("12:58"), t("18:10"))]   # 表1
vpn = {"V1": (t("07:40"), t("08:30")), "V2": (t("10:15"), t("10:45")), "V3": (t("20:30"), t("21:15"))}  # 表2
ops = {  # 表3
    "(一)": ("08:12", "V1"), "(二)": ("10:31", "V2"), "(三)": ("12:40", "PC"),
    "(四)": ("13:05", "PC"), "(五)": ("18:06", "PC"), "(六)": ("20:47", "V3"),
}
def is_inside(m): return any(a <= m <= b for a, b in inside)
def overlaps(v): s, e = vpn[v]; return any(s <= b and a <= e for a, b in inside)

impossible = []
for k, (tm, src) in ops.items():
    if src == "PC":
        if not is_inside(t(tm)): impossible.append(k)   # 規則2
    else:
        if overlaps(src): impossible.append(k)           # 規則1
OPTIONS = {"ア": ["(二)"], "イ": ["(三)"], "ウ": ["(二)", "(三)"], "エ": ["(二)", "(三)", "(五)"],
           "オ": ["(一)", "(二)", "(三)", "(六)"], "カ": ["(二)", "(三)", "(四)", "(五)"]}
correct, notes = [], {}
for mark, sel in OPTIONS.items():
    ok = sel == impossible
    notes[mark] = f"選択肢 {sel}，規則で判定した結果 {impossible}"
    if ok: correct.append(mark)
report(correct, notes)
