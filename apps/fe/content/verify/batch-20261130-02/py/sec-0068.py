# sec-0068：境界ルータの入り・出のフィルタ（なりすまし送信元の破棄）
import ipaddress as ip
from pseudo import report

N = ip.ip_network
PRIVATE = [N("10.0.0.0/8"), N("172.16.0.0/12"), N("192.168.0.0/16")]   # 図1 (1)
A_USE = N("203.0.113.0/27")      # 表1「A社が使う」
B_USE = N("203.0.113.32/28")     # 表1「B社が使う」
UNUSED = N("203.0.113.48/28")    # 表1「どこにも使っていない」
NAT_SRC = N("10.1.0.0/16")       # アドレス変換の対象は社内LANだけ（検証LAN 10.2.0.0/16 は対象外）
NAT_ADDR = ip.ip_address("203.0.113.10")

def dropped(direction, src):
    a = ip.ip_address(src)
    if direction == "入り":
        return any(a in p for p in PRIVATE) or a in A_USE or a in UNUSED
    # 出：アドレス変換の後の送信元で判定。対象外は届いたときの送信元で判定
    if a in NAT_SRC:
        a = NAT_ADDR
    return a not in A_USE

# 表2
PKTS = {"(一)": ("入り", "203.0.113.40"), "(二)": ("入り", "203.0.113.12"), "(三)": ("入り", "192.168.5.9"),
        "(四)": ("出", "10.1.3.4"), "(五)": ("出", "10.2.0.8"), "(六)": ("出", "203.0.113.22"),
        "(七)": ("出", "203.0.113.35"), "(八)": ("入り", "203.0.113.50")}
drop = [k for k, (d, s) in PKTS.items() if dropped(d, s)]

OPTIONS = {"ア": ["(二)", "(三)", "(五)", "(七)", "(八)"],
           "イ": ["(二)", "(三)", "(五)", "(七)"],
           "ウ": ["(二)", "(三)", "(七)", "(八)"],
           "エ": ["(一)", "(二)", "(三)", "(五)", "(八)"],
           "オ": ["(二)", "(三)", "(四)", "(五)", "(七)", "(八)"]}
correct, notes = [], {}
for mark, opt in OPTIONS.items():
    ok = opt == drop
    notes[mark] = f"選択肢 {opt} / 判定で捨てるもの {drop}"
    if ok:
        correct.append(mark)
report(correct, notes)
