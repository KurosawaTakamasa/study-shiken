"""
sec-0065（プロキシサーバのログ・DHCPサーバの割当ての記録・資産台帳を突き合わせて，不正なサーバへの通信を試みた機器を特定する）の確かめ用プログラム。
表1〜表3と図1の手順を，そのまま Python に書き直して隔離する機器を求め，解答群のうち正解の「イ」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの誤解（遮断された通信を除く，最初の割当て・最後の割当てだけで判断する，サーバを除く）から出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

BAD_HOST = "sync.cdn-x.example"


def minutes(hhmm):
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


# 表1：プロキシサーバのログ（時刻，送信元のIPアドレス，宛先のホスト名，結果）
PROXY_LOG = [
    ("08:55", "192.168.20.31", "sync.cdn-x.example", "許可"),
    ("09:20", "192.168.20.12", "www.example.org", "許可"),
    ("09:41", "192.168.10.5", "sync.cdn-x.example", "許可"),
    ("10:26", "192.168.20.12", "sync.cdn-x.example", "遮断"),
    ("11:03", "192.168.20.47", "mail.example.net", "許可"),
    ("13:15", "192.168.20.31", "sync.cdn-x.example", "遮断"),
    ("14:48", "192.168.20.47", "www.example.com", "許可"),
]
# 表2：DHCPサーバの割当ての記録（IPアドレス，MACアドレス，開始時刻，終了時刻）
DHCP = [
    ("192.168.20.12", "a1", "08:32", "12:01"),
    ("192.168.20.31", "a2", "08:41", "12:15"),
    ("192.168.20.47", "a3", "08:50", "17:48"),
    ("192.168.20.12", "a4", "12:20", "17:55"),
    ("192.168.20.31", "a5", "12:30", "18:02"),
]
# 表3：資産台帳（MACアドレス又は固定のIPアドレス → 機器）
PC_BY_MAC = {"a1": "PC-101", "a2": "PC-102", "a3": "PC-103", "a4": "PC-104", "a5": "PC-105"}
SERVER_BY_IP = {"192.168.10.5": "SV-01", "192.168.10.8": "SV-02"}

ORDER = ["PC-101", "PC-102", "PC-103", "PC-104", "PC-105", "SV-01", "SV-02"]


def mac_at(ip, t, mode="time"):
    """時刻 t に ip を割り当てられていた MAC アドレス。mode で誤解のしかたを再現する"""
    rows = [r for r in DHCP if r[0] == ip]
    if mode == "first":
        return rows[0][1]
    if mode == "last":
        return rows[-1][1]
    hits = [r[1] for r in rows if minutes(r[2]) <= minutes(t) <= minutes(r[3])]
    assert len(hits) == 1, (ip, t, hits)  # 時刻を含む割当てはちょうど1行（問題文の情報だけで決まる）
    return hits[0]


def isolate(include_blocked=True, mode="time", include_server=True):
    found = set()
    for t, ip, host, result in PROXY_LOG:
        if host != BAD_HOST:
            continue
        if result == "遮断" and not include_blocked:
            continue
        if ip in SERVER_BY_IP:
            if include_server:
                found.add(SERVER_BY_IP[ip])
        else:
            found.add(PC_BY_MAC[mac_at(ip, t, mode)])
    return "，".join(sorted(found, key=ORDER.index))


CHOICES = {
    "ア": "PC-102，SV-01",
    "イ": "PC-101，PC-102，PC-105，SV-01",
    "ウ": "PC-101，PC-102，SV-01",
    "エ": "PC-104，PC-105，SV-01",
    "オ": "PC-101，PC-102，PC-105",
}
answer = isolate()
assert [k for k, v in CHOICES.items() if v == answer] == ["イ"]
assert isolate(include_blocked=False) == CHOICES["ア"]  # 遮断された通信を除いた
assert isolate(mode="first") == CHOICES["ウ"]  # 最初の割当てだけで判断した
assert isolate(mode="last") == CHOICES["エ"]  # 最後の割当て（調査した時点）で判断した
assert isolate(include_server=False) == CHOICES["オ"]  # サーバを除いた
