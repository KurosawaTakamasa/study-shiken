# sec-0063：中継サーバRを通らずにWebサーバWに届く通信
# 根拠：図1（R は 443 の要求を検査し，送信元を R の IP にして W に転送。FW は「送信元 全て→203.0.113.20:443 許可」だけ）
#       表1（www→.10，origin→.20）、図1の最後の行（名前でも IP 直接でも接続できる）
from pseudo import report

R_IP, W_IP = "203.0.113.10", "203.0.113.20"
DNS = {"www.kagu-a.example": R_IP, "origin.kagu-a.example": W_IP}   # 表1

# 表2の通信：(項番, 送信元, 宛先の指定)
TRAFFIC = {"(一)": ("利用者", "www.kagu-a.example"), "(二)": ("第三者", "origin.kagu-a.example"),
           "(三)": ("第三者", W_IP), "(四)": ("第三者", R_IP)}

def fw_allow_all(src_ip, dst_ip):            # 現在の FW のルール（宛先 W:443 なら送信元を問わず許可）
    return dst_ip == W_IP
def fw_only_r(src_ip, dst_ip):               # 対策案：送信元を R だけに限定
    return dst_ip == W_IP and src_ip == R_IP

def deliver(src, target, fw, dns=DNS):
    """W に届くかと，R の検査を通ったかを返す"""
    dst = dns.get(target, target)
    if target not in dns and not target[0].isdigit():
        return ("名前を引けない", False, False)
    if dst == R_IP:                          # R が検査（攻撃なら捨てる。正常なら R の IP で W へ）
        reaches = fw(R_IP, W_IP)
        return ("R経由", reaches, True)
    if dst == W_IP:
        reaches = fw("インターネットの送信元", W_IP)
        return ("直接", reaches, False)
    return ("不明", False, False)

def bypass_set(fw, dns=DNS):
    return sorted(k for k, (s, t) in TRAFFIC.items() if deliver(s, t, fw, dns)[1] and not deliver(s, t, fw, dns)[2])

def user_ok(fw, dns=DNS):                    # 利用者の通信（一）が W に届くか
    return deliver(*TRAFFIC["(一)"], fw, dns)[1]

# 対策 b の評価：対策後に「検査を受けずに W に届く通信」が残らず，かつ利用者の通信が届くか
def eval_b(kind):
    if kind == "rule":       # R の検査ルールを増やす → 直接届く通信は R を通らないので変わらない
        fw, dns = fw_allow_all, DNS
    elif kind == "fw":
        fw, dns = fw_only_r, DNS
    elif kind == "rename":   # 名前の変更 → IP 直接指定 (三) は防げない
        fw, dns = fw_allow_all, {"www.kagu-a.example": R_IP, "x9q-origin.kagu-a.example": W_IP}
    remaining = bypass_set(fw, dns)
    # 名前変更後でも (三) のように IP 直接指定は残る（図1の最後の行）
    return (not remaining and user_ok(fw, dns)), remaining

A_CORRECT = bypass_set(fw_allow_all)
OPTIONS = {
    "ア": (["(三)", "(二)"], "rule"), "イ": (["(三)"], "fw"), "ウ": (["(三)", "(二)"], "fw"),
    "エ": (["(三)", "(二)"], "rename"), "オ": (["(一)", "(三)", "(二)"], "fw"), "カ": (["(二)"], "rename"),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    a_ok = sorted(a) == A_CORRECT
    b_ok, remain = eval_b(b)
    ok = a_ok and b_ok
    notes[mark] = f"a {sorted(a)}（正しい集合 {A_CORRECT}）: {a_ok}／b の対策後も検査なしで届く通信 {remain}（b が条件を満たすか: {b_ok}）"
    if ok:
        correct.append(mark)
report(correct, notes)
