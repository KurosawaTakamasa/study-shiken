# sec-0052：メールサーバの中継の制限（第三者による中継）。
import ipaddress
from pseudo import report

def ip(s): return int(ipaddress.IPv4Address(s))
def in_range(addr, lo, hi): return ip(lo) <= ip(addr) <= ip(hi)

# 本文：A社は本社 203.0.113.0〜63、支店 203.0.113.192〜255
def is_a_network(addr):
    return in_range(addr, "203.0.113.0", "203.0.113.63") or in_range(addr, "203.0.113.192", "203.0.113.255")

# 表1（変更後）：上から順に最初に当てはまったルール
def accept_after(addr, dom):
    if in_range(addr, "203.0.113.0", "203.0.113.255"):
        return True             # ルール1（変更後）
    if dom == "a-sha.example.jp":
        return True             # ルール2
    return False                # ルール3

# 表2（送信者のメールアドレスは自由に書けるので判定に使わない：注記）
MAILS = {
    "(一)": ("203.0.113.200", "b-sha.example.com"),
    "(二)": ("203.0.113.100", "c-sha.example.net"),
    "(三)": ("198.51.100.7", "a-sha.example.jp"),
    "(四)": ("198.51.100.20", "d-sha.example.org"),
    "(五)": ("203.0.113.150", "f-sha.example.com"),
}
# 設問の定義：A社以外の接続元から，宛先が a-sha.example.jp でないメールを受け付けて中継する
relay = {k for k, (a, d) in MAILS.items()
         if not is_a_network(a) and d != "a-sha.example.jp" and accept_after(a, d)}
print(sorted(relay))
OPTIONS = {"ア": {"(一)", "(二)", "(五)"}, "イ": {"(五)"}, "ウ": {"(二)", "(四)", "(五)"},
           "エ": {"(二)", "(五)"}, "オ": {"(二)", "(三)", "(五)"}, "カ": {"(一)", "(二)", "(三)", "(五)"}}
correct, notes = [], {}
for mk, s in OPTIONS.items():
    ok = s == relay
    notes[mk] = f"{sorted(s)}：第三者中継は {sorted(relay)}。不足 {sorted(relay - s)}、余分 {sorted(s - relay)}"
    if ok:
        correct.append(mk)
report(correct, notes)
