# sec-0033：無線LANアクセスポイントの設定の点検
# 図1の規則1〜4を関数にし、表1の各行を判定する。
from pseudo import report

ROWS = {
    "一": ("業務用", "802.1X認証", "WPA3", "VLAN10", {"VLAN10"}),
    "二": ("来客用", "事前共有鍵", "WPA2", "VLAN20", {"VLAN10"}),
    "三": ("業務用", "事前共有鍵", "WPA3", "VLAN10", {"VLAN10"}),
    "四": ("来客用", "事前共有鍵", "WPA2", "VLAN10", {"VLAN10"}),
    "五": ("業務用", "802.1X認証", "WPA2", "VLAN10", {"VLAN10", "VLAN20"}),
    "六": ("来客用", "事前共有鍵", "WPA2", "VLAN20", {"VLAN10"}),
}
def violations(use, auth, encm, vlan, mgmt):
    v = []
    if use == "業務用" and auth != "802.1X認証": v.append("規則1")
    if use == "来客用" and (auth not in ("802.1X認証", "事前共有鍵") or vlan != "VLAN20"): v.append("規則2")
    if encm not in ("WPA2", "WPA3"): v.append("規則3")
    if mgmt != {"VLAN10"}: v.append("規則4")
    return v
res = {k: violations(*r) for k, r in ROWS.items()}
print(res)
ng = {k for k, v in res.items() if v}
OPTIONS = {
    "ア": {"三", "四"}, "イ": {"三", "五"}, "ウ": {"三", "四", "五"},
    "エ": {"四", "五", "六"}, "オ": {"三", "四", "五", "六"}, "カ": {"二", "三", "四", "五"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    notes[m] = f"{sorted(s)}：違反 {sorted(ng)} と{'一致' if s == ng else '不一致'}"
    if s == ng: correct.append(m)
report(correct, notes)
