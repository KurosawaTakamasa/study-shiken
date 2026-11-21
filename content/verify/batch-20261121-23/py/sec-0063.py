# sec-0063：中継サーバRを迂回してWebサーバWに届く通信と、その対策
from pseudo import report

R_IP, W_IP = "203.0.113.10", "203.0.113.20"
DNS = {"www.kagu-a.example": R_IP, "origin.kagu-a.example": W_IP}   # 表1（誰でも引ける）
THIRD = "198.51.100.7"   # インターネット上の第三者（任意のアドレス）
USER = "192.0.2.50"

# 表2：(送信元, 宛先の指定, 攻撃を含むか)。いずれも443番ポート
COMMS = {
    "(一)": (USER, "www.kagu-a.example", False),
    "(二)": (THIRD, "origin.kagu-a.example", True),
    "(三)": (THIRD, W_IP, True),
    "(四)": (THIRD, R_IP, True),
}

def resolve(target, dns):
    return dns.get(target, target)    # 名前ならDNSで調べる。IPアドレスならそのまま

def fw_allows(src, fw_src):            # 図1：ファイアウォールF（宛先 W:443 のみ許可）
    return fw_src is None or src == fw_src

def deliver(src, target, attack, dns, fw_src=None, r_rules_more=False):
    """戻り値：(Wに届くか, Rの検査を受けたか)"""
    dst = resolve(target, dns)
    if dst is None:
        return (False, False)
    if dst == R_IP:                    # Rが検査。攻撃は捨てる。転送元はRのIP
        if attack:
            return (False, True)
        return (fw_allows(R_IP, fw_src), True)
    if dst == W_IP:                    # 直接Wへ。Rの検査はない
        return (fw_allows(src, fw_src), False)
    return (False, False)

def bypass_set(**kw):
    dns = kw.pop("dns", DNS)
    out = []
    for k, (src, tgt, atk) in COMMS.items():
        reached, inspected = deliver(src, tgt, atk, dns, **kw)
        if reached and not inspected:
            out.append(k)
    return out

# 対策の効果を調べるときは、攻撃者は名前の変更後もIPアドレス 203.0.113.20 を直接指定できる（図1の最後の項目）
def measure_ok(measure):
    dns = dict(DNS)
    kw = {}
    if measure == "rename":
        dns.pop("origin.kagu-a.example"); dns["x9q2-maint.kagu-a.example"] = W_IP
    elif measure == "fw":
        kw["fw_src"] = R_IP
    elif measure == "rules":
        kw["r_rules_more"] = True     # Rの検査はRを通る通信にしか効かない
    # (三) のようにIPアドレスを直接指定する通信が、なお検査なしで届くか
    direct = deliver(THIRD, W_IP, True, dns, **kw)
    bypass = direct[0] and not direct[1]
    user_ok = deliver(USER, "www.kagu-a.example", False, dns, **kw)[0]   # 利用者の通信 (一) は届くか
    return (not bypass) and user_ok, f"直接指定の迂回 {'残る' if bypass else 'なくなる'}、利用者の通信 {'届く' if user_ok else '届かない'}"

OPTIONS = {
    "ア": (["(二)"], "rename"),
    "イ": (["(三)"], "fw"),
    "ウ": (["(二)", "(三)"], "rules"),
    "エ": (["(二)", "(三)"], "rename"),
    "オ": (["(二)", "(三)"], "fw"),
    "カ": (["(一)", "(二)", "(三)"], "fw"),
}
actual = bypass_set()
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    mok, mnote = measure_ok(b)
    ok = a == actual and mok
    notes[mark] = f"a={a}（実際の迂回 {actual}）、対策 {b}：{mnote}"
    if ok:
        correct.append(mark)
report(correct, notes)
