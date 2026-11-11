# sec-0034：工場の制御ネットワークを守るパケットフィルタリング
# 表1の規則を項番順に調べ、最初に一致した規則を適用（どれにも一致しなければ拒否）。表2は全て「通信の開始の要求」なので、
# 「許可した通信の応答は通過」は当てはまらない。
from ipaddress import ip_address, ip_network
from pseudo import report

RULES = [
    ("192.168.10.5/32", "192.168.50.0/24", "TCP/22", "許可"),
    ("192.168.50.20/32", "192.168.10.30/32", "TCP/443", "許可"),
    ("192.168.10.0/24", "192.168.50.0/24", "全て", "拒否"),
    ("192.168.10.0/24", "192.168.50.20/32", "TCP/443", "許可"),
    ("192.168.50.0/24", "192.168.10.0/24", "全て", "拒否"),
]
REQ = {
    "一": ("192.168.10.5", "192.168.50.11", "TCP/22"),
    "二": ("192.168.10.31", "192.168.50.20", "TCP/443"),
    "三": ("192.168.50.20", "192.168.10.30", "TCP/443"),
    "四": ("192.168.10.5", "192.168.50.20", "TCP/443"),
    "五": ("192.168.50.11", "192.168.10.5", "TCP/22"),
}
def judge(src, dst, svc):
    for i, (s, d, sv, act) in enumerate(RULES, 1):
        if ip_address(src) in ip_network(s) and ip_address(dst) in ip_network(d) and sv in ("全て", svc):
            return act == "許可", f"項番{i}（{act}）"
    return False, "一致なし（拒否）"
res = {k: judge(*r) for k, r in REQ.items()}
print(res)
ok = {k for k, (a, _) in res.items() if a}
OPTIONS = {
    "ア": {"一", "二", "三"}, "イ": {"一", "三", "五"}, "ウ": {"一", "二", "三", "四"},
    "エ": {"三", "四"}, "オ": {"一", "三"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    notes[m] = f"{sorted(s)}：通過 {sorted(ok)}（{res}）と{'一致' if s == ok else '不一致'}"
    if s == ok: correct.append(m)
report(correct, notes)
