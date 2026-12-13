"""
sec-0074（DMZ がある構成で，上から順に調べるファイアウォールの規則に照らして，通る通信と通らない通信を判断する）の確かめ用プログラム。
表2の規則と表3の通信の例をデータにし，図1の動作（上から順に調べて最初に合った規則に従う，許可された通信の応答は通す）で判定して，
解答群のうち正解の「イ」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落とし（応答を通さない，規則1をDMZ全体あてと読む，後ろにある許可の規則を先に当てはめる，
/28 の範囲を取り違える）から出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""
import ipaddress

DMZ = ipaddress.ip_network("203.0.113.0/28")
LAN = ipaddress.ip_network("10.1.0.0/16")


def match_addr(spec, addr):
    """規則の送信元・宛先の書き方（インターネット，DMZ，社内LAN，全て，アドレス，範囲）に addr が合うか"""
    ip = ipaddress.ip_address(addr)
    if spec == "全て":
        return True
    if spec == "インターネット":
        return ip not in DMZ and ip not in LAN
    if spec == "DMZ":
        return ip in DMZ
    if spec == "社内LAN":
        return ip in LAN
    return ip in ipaddress.ip_network(spec)


# 表2：（項番，送信元，宛先，宛先ポート，動作）。ポートの None は「全て」
RULES = [
    (1, "インターネット", "203.0.113.2/32", {443}, "許可"),
    (2, "インターネット", "203.0.113.3/32", {25}, "許可"),
    (3, "203.0.113.2/32", "10.1.10.5/32", {5432}, "許可"),
    (4, "DMZ", "社内LAN", None, "拒否"),
    (5, "203.0.113.3/32", "10.1.10.6/32", {25}, "許可"),
    (6, "10.1.20.0/28", "DMZ", {22}, "許可"),
    (7, "社内LAN", "DMZ", {22}, "拒否"),
    (8, "社内LAN", "DMZ", {25, 443}, "許可"),
    (9, "社内LAN", "インターネット", {443}, "許可"),
    (10, "全て", "全て", None, "拒否"),
]


def decide(src, dst, port, rules):
    """開始の要求を，規則の上から順に調べる。(動作, 合った規則の項番) を返す"""
    for no, s, d, ports, action in rules:
        if match_addr(s, src) and match_addr(d, dst) and (ports is None or port in ports):
            return action, no
    raise AssertionError("最後の規則が全てに合うので，ここには来ない")


# 表3：項番 →（送信元，宛先，宛先ポート，応答なら元の開始の要求）
PACKETS = {
    "(一)": ("198.51.100.7", "203.0.113.3", 443, None),
    "(二)": ("203.0.113.2", "10.1.10.5", 5432, None),
    "(三)": ("203.0.113.3", "10.1.10.6", 25, None),
    "(四)": ("10.1.20.12", "203.0.113.2", 22, None),
    "(五)": ("10.1.20.20", "203.0.113.2", 22, None),
    "(六)": ("203.0.113.2", "198.51.100.7", None, ("198.51.100.7", "203.0.113.2", 443)),
}


def passes(item, rules=RULES, no_reply=False):
    src, dst, port, origin = PACKETS[item]
    if origin is not None:
        if no_reply:
            return False  # 誤解：応答も規則で調べ，DMZ からインターネットへの許可がないので通らない
        return decide(*origin, rules)[0] == "許可"  # 図1：許可された通信の応答は通す
    return decide(src, dst, port, rules)[0] == "許可"


def answer_set(**kw):
    return "，".join(k for k in PACKETS if passes(k, **kw))


def changed(no, **fields):
    """規則を1つだけ書き換えた表を作る（誤解を当てはめるため）"""
    out = []
    for r in RULES:
        if r[0] == no:
            r = (r[0], fields.get("src", r[1]), fields.get("dst", r[2]), r[3], r[4])
        out.append(r)
    return out


CHOICES = {
    "ア": "(二)，(四)",
    "イ": "(二)，(四)，(六)",
    "ウ": "(一)，(二)，(四)，(六)",
    "エ": "(二)，(三)，(四)，(六)",
    "オ": "(二)，(四)，(五)，(六)",
}
answer = answer_set()
assert [k for k, v in CHOICES.items() if v == answer] == ["イ"]
# 各通信がどの規則で決まるか（解説に書いた項番）
assert decide("198.51.100.7", "203.0.113.3", 443, RULES) == ("拒否", 10)
assert decide("203.0.113.2", "10.1.10.5", 5432, RULES) == ("許可", 3)
assert decide("203.0.113.3", "10.1.10.6", 25, RULES) == ("拒否", 4)
assert decide("10.1.20.12", "203.0.113.2", 22, RULES) == ("許可", 6)
assert decide("10.1.20.20", "203.0.113.2", 22, RULES) == ("拒否", 7)
assert decide("198.51.100.7", "203.0.113.2", 443, RULES) == ("許可", 1)
# 10.1.20.0/28 は 10.1.20.0〜10.1.20.15
net = ipaddress.ip_network("10.1.20.0/28")
assert str(net[0]) == "10.1.20.0" and str(net[-1]) == "10.1.20.15"

assert answer_set(no_reply=True) == CHOICES["ア"]  # 応答を通さないと考えた
assert answer_set(rules=changed(1, dst="203.0.113.0/28")) == CHOICES["ウ"]  # 規則1を DMZ 全体あてと読んだ
# 規則5（許可）が規則4（拒否）より先に効くと考えた
swapped = [RULES[0], RULES[1], RULES[2], RULES[4], RULES[3]] + RULES[5:]
assert answer_set(rules=swapped) == CHOICES["エ"]
assert answer_set(rules=changed(6, src="10.1.20.0/24")) == CHOICES["オ"]  # /28 を 10.1.20.0〜10.1.20.255 と取り違えた
