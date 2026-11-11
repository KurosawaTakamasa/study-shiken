# sec-0035：送信元のIPアドレスによるメールの送信ドメインの確認
# 図1：送信ドメインの許可範囲に接続元IPが含まれれば合格、含まれなければ不合格、公開なしは判定なし。図2：不合格だけ隔離。
# 判定は送信者のメールアドレスのドメインと接続元IPだけで行い、備考（本物か偽物か）は判定に使わない。
from ipaddress import ip_address, ip_network
from pseudo import report

ALLOW = {
    "b-corp.example": ["203.0.113.0/28", "198.51.100.7/32"],
    "c-corp.example": ["198.51.100.64/26"],
    "d-corp.example": None,
}
MAIL = {
    "一": ("sales@b-corp.example", "203.0.113.14"),
    "二": ("info@b-corp.example", "203.0.113.18"),
    "三": ("order@c-corp.example", "198.51.100.100"),
    "四": ("order@c-corp.example", "198.51.100.130"),
    "五": ("staff@d-corp.example", "192.0.2.50"),
    "六": ("sales@b-corp.example", "192.0.2.200"),
}
def verdict(addr, ip):
    r = ALLOW[addr.split("@")[1]]
    if r is None: return "判定なし"
    return "合格" if any(ip_address(ip) in ip_network(n) for n in r) else "不合格"
res = {k: verdict(*v) for k, v in MAIL.items()}
print(res)
q = {k for k, v in res.items() if v == "不合格"}
OPTIONS = {
    "ア": {"二", "四"}, "イ": {"二", "四", "五"}, "ウ": {"四", "六"},
    "エ": {"二", "四", "六"}, "オ": {"二", "四", "五", "六"}, "カ": {"二", "三", "四", "六"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    notes[m] = f"{sorted(s)}：隔離 {sorted(q)}（{res}）と{'一致' if s == q else '不一致'}"
    if s == q: correct.append(m)
report(correct, notes)
