# sec-0074：FW の規則（表2）を上から順に照らし，表3のパケットが通るかを判定する。
import ipaddress
from pseudo import report

ZONES = {
    "インターネット": None,  # DMZ と社内LAN 以外の全て
    "DMZ": ipaddress.ip_network("203.0.113.0/28"),
    "社内LAN": ipaddress.ip_network("10.1.0.0/16"),
}


def in_spec(addr, spec):
    a = ipaddress.ip_address(addr)
    if spec == "全て":
        return True
    if spec == "インターネット":
        return a not in ZONES["DMZ"] and a not in ZONES["社内LAN"]
    if spec in ZONES:
        return a in ZONES[spec]
    return a in ipaddress.ip_network(spec if "/" in spec else spec + "/32")


# 表2：項番，送信元，宛先，宛先ポート（None=全て），動作
RULES = [
    (1, "インターネット", "203.0.113.2", {443}, "許可"),
    (2, "インターネット", "203.0.113.3", {25}, "許可"),
    (3, "203.0.113.2", "10.1.10.5", {5432}, "許可"),
    (4, "DMZ", "社内LAN", None, "拒否"),
    (5, "203.0.113.3", "10.1.10.6", {25}, "許可"),
    (6, "10.1.20.0/28", "DMZ", {22}, "許可"),
    (7, "社内LAN", "DMZ", {22}, "拒否"),
    (8, "社内LAN", "DMZ", {25, 443}, "許可"),
    (9, "社内LAN", "インターネット", {443}, "許可"),
    (10, "全て", "全て", None, "拒否"),
]


def judge(src, dst, port):
    for no, s, d, ports, act in RULES:
        if in_spec(src, s) and in_spec(dst, d) and (ports is None or port in ports):
            return act == "許可", no
    return False, None


# 表3
PACKETS = {
    "(一)": ("198.51.100.7", "203.0.113.3", 443),
    "(二)": ("203.0.113.2", "10.1.10.5", 5432),
    "(三)": ("203.0.113.3", "10.1.10.6", 25),
    "(四)": ("10.1.20.12", "203.0.113.2", 22),
    "(五)": ("10.1.20.20", "203.0.113.2", 22),
}
passed, log = set(), {}
for k, (s, d, p) in PACKETS.items():
    ok, no = judge(s, d, p)
    log[k] = f"規則{no}で{'許可' if ok else '拒否'}"
    if ok:
        passed.add(k)
# (六) は応答。元の開始の要求（198.51.100.7 → 203.0.113.2 TCP 443）が許可されていれば通る（図1の2つめ）
ok6, no6 = judge("198.51.100.7", "203.0.113.2", 443)
log["(六)"] = f"元の要求が規則{no6}で{'許可' if ok6 else '拒否'}→応答は{'通る' if ok6 else '発生しない'}"
if ok6:
    passed.add("(六)")
print(log, sorted(passed))

OPTIONS = {
    "ア": {"(二)", "(四)"},
    "イ": {"(二)", "(四)", "(六)"},
    "ウ": {"(一)", "(二)", "(四)", "(六)"},
    "エ": {"(二)", "(三)", "(四)", "(六)"},
    "オ": {"(二)", "(四)", "(五)", "(六)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == passed
    notes[mark] = "判定結果と一致" if ok else f"足りない {sorted(passed - s)}，余分 {sorted(s - passed)}（{log}）"
    if ok:
        correct.append(mark)
report(correct, notes)
