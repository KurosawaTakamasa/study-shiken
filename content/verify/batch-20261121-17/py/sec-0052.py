# sec-0052：表1（変更後）のルールで表2のメールを処理し、第三者による中継に当たるものを判定する
import ipaddress
from pseudo import report

def ip(s): return int(ipaddress.IPv4Address(s))
def in_range(x, lo, hi): return ip(lo) <= ip(x) <= ip(hi)
A_DOMAIN = "a-sha.example.jp"
# A社のネットワーク（本文）：本社 .0〜.63、支店 .192〜.255。.64〜.191 は他組織
def is_a_net(x): return in_range(x, "203.0.113.0", "203.0.113.63") or in_range(x, "203.0.113.192", "203.0.113.255")
RULES = [  # 表1 変更後。上から順に、最初に当てはまったもの
    (lambda src, dom: in_range(src, "203.0.113.0", "203.0.113.255"), "受け付ける"),
    (lambda src, dom: dom == A_DOMAIN, "受け付ける"),
    (lambda src, dom: True, "拒否する"),
]
def handle(src, dom):
    for cond, act in RULES:
        if cond(src, dom): return act
MAILS = {  # 表2（送信者アドレスは自由に書けるので判定に使わない）
    "(一)": ("203.0.113.200", "b-sha.example.com"),
    "(二)": ("203.0.113.100", "c-sha.example.net"),
    "(三)": ("198.51.100.7", "a-sha.example.jp"),
    "(四)": ("198.51.100.20", "d-sha.example.org"),
    "(五)": ("203.0.113.150", "f-sha.example.com"),
}
relay = sorted(k for k, (src, dom) in MAILS.items()
               if handle(src, dom) == "受け付ける" and not is_a_net(src) and dom != A_DOMAIN)
print({k: (handle(*v), is_a_net(v[0])) for k, v in MAILS.items()}, relay)
OPTIONS = {"ア": ["(五)"], "イ": ["(二)", "(五)"], "ウ": ["(一)", "(二)", "(五)"],
           "エ": ["(二)", "(三)", "(五)"], "オ": ["(二)", "(四)", "(五)"], "カ": ["(一)", "(二)", "(三)", "(五)"]}
correct, notes = [], {}
for mark, opt in OPTIONS.items():
    ok = sorted(opt) == relay
    notes[mark] = f"選択肢 {opt}／判定 {relay}" + ("（一致）" if ok else f"（不足 {sorted(set(relay)-set(opt))}、余分 {sorted(set(opt)-set(relay))}）")
    if ok: correct.append(mark)
report(correct, notes)
