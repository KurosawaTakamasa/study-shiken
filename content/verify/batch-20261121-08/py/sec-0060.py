# sec-0060：入退室・VPN・操作の記録の突き合わせ
from pseudo import report

def t(s):
    h, m = s.split(":"); return int(h) * 60 + int(m)

# 表1：入室〜退室の区間（社内にいる時間帯）
inside = [(t("08:52"), t("12:05")), (t("12:58"), t("18:10"))]
# 表2
vpn = {"V1": (t("07:40"), t("08:30")), "V2": (t("10:15"), t("10:45")), "V3": (t("20:30"), t("21:15"))}
# 表3
ops = [("(一)", t("08:12"), "V1"), ("(二)", t("10:31"), "V2"), ("(三)", t("12:40"), "PC"),
       ("(四)", t("13:05"), "PC"), ("(五)", t("18:06"), "PC"), ("(六)", t("20:47"), "V3")]

def is_inside(x): return any(a <= x <= b for a, b in inside)
def overlap(v): return any(not (v[1] < a or b < v[0]) for a, b in inside)

impossible = []
for no, tm, src in ops:
    if src == "PC":
        if not is_inside(tm): impossible.append(no)       # 規則2
    else:
        if overlap(vpn[src]): impossible.append(no)       # 規則1
print("本人ではあり得ない:", impossible)

OPTIONS = {"ア": ["(二)"], "イ": ["(三)"], "ウ": ["(二)", "(三)", "(五)"], "エ": ["(二)", "(三)"],
           "オ": ["(一)", "(二)", "(三)", "(六)"], "カ": ["(二)", "(三)", "(四)", "(五)"]}
correct = [k for k, v in OPTIONS.items() if v == impossible]
notes = {k: f"{v}：判定結果 {impossible} と{'一致' if v == impossible else '不一致'}" for k, v in OPTIONS.items()}
report(correct, notes)
