# sec-0065：プロキシのログ・DHCP の記録・資産台帳を突き合わせて隔離する機器を求める
from pseudo import report


def mins(t):
    h, m = t.split(":")
    return int(h) * 60 + int(m)


BAD = "sync.cdn-x.example"
# 表1 プロキシサーバのログ（sync.cdn-x.example への通信は全て載っている）
LOG = [
    ("08:55", "192.168.20.31", BAD, "許可"),
    ("09:20", "192.168.20.12", "www.example.org", "許可"),
    ("09:41", "192.168.10.5", BAD, "許可"),
    ("10:26", "192.168.20.12", BAD, "遮断"),
    ("11:03", "192.168.20.47", "mail.example.net", "許可"),
    ("13:15", "192.168.20.31", BAD, "遮断"),
    ("14:48", "192.168.20.47", "www.example.com", "許可"),
]
# 表2 DHCP の割当て（この日の全て）
DHCP = [
    ("192.168.20.12", "a1", "08:32", "12:01"),
    ("192.168.20.31", "a2", "08:41", "12:15"),
    ("192.168.20.47", "a3", "08:50", "17:48"),
    ("192.168.20.12", "a4", "12:20", "17:55"),
    ("192.168.20.31", "a5", "12:30", "18:02"),
]
# 表3 資産台帳
ASSET = {"a1": "PC-101", "a2": "PC-102", "a3": "PC-103", "a4": "PC-104", "a5": "PC-105",
         "192.168.10.5": "SV-01", "192.168.10.8": "SV-02"}


def isolate():
    out = set()
    for t, ip, host, _result in LOG:
        if host != BAD:  # 図1：不正なサーバへの通信を試みた機器。遮断された通信も対象
            continue
        if ip in ASSET:  # サーバ：固定 IP から資産台帳で求める
            out.add(ASSET[ip])
            continue
        # PC：その時刻にその IP を割り当てられていた MAC（開始〜終了の間）
        hit = [mac for dip, mac, s, e in DHCP if dip == ip and mins(s) <= mins(t) <= mins(e)]
        assert len(hit) == 1, (t, ip, hit)
        out.add(ASSET[hit[0]])
    return out


ans = isolate()
OPTIONS = {
    "ア": {"PC-102", "SV-01"},
    "イ": {"PC-101", "PC-102", "PC-105", "SV-01"},
    "ウ": {"PC-101", "PC-102", "SV-01"},
    "エ": {"PC-104", "PC-105", "SV-01"},
    "オ": {"PC-101", "PC-102", "PC-105"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == ans
    notes[mark] = f"{sorted(s)}：{'一致' if ok else '不一致'}（不足 {sorted(ans - s)}、余分 {sorted(s - ans)}）"
    if ok:
        correct.append(mark)
print("求めた機器", sorted(ans))
report(correct, notes)
