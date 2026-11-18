# sec-0043：在宅勤務の VPN（スプリットトンネル）と，プロキシサーバ P を経由する通信
# 図1・表1・表2 をデータに書き写し，図1のルールを関数にして各通信がプロキシ P を通るかを判定する。
import ipaddress
from pseudo import report

# 表1：VPN を通す宛先
VPN_ROUTES = [ipaddress.ip_network("10.1.0.0/16"), ipaddress.ip_network("203.0.113.0/24")]
LAN = ipaddress.ip_network("10.1.0.0/16")   # 図1：社内LANのアドレス範囲

# 表2：(項番, 送信元, 宛先IP, Web の通信か)
TRAFFIC = [
    ("(一)", "在宅PC", "10.1.2.5", False),      # ファイルサーバF のファイルを開く（Web の通信ではない／社内宛て）
    ("(二)", "在宅PC", "203.0.113.20", True),   # クラウドサービスCの Web サーバ
    ("(三)", "在宅PC", "198.51.100.8", True),   # C のファイル配信用サーバ（表1の範囲外）
    ("(四)", "在宅PC", "192.0.2.30", True),     # 取引先の Web サイト
    ("(五)", "社内PC", "192.0.2.30", True),     # 社内PC から取引先の Web サイト
]

def enters_lan(src, dst):
    """図1の3つ目：在宅PCは宛先が表1の範囲のときだけ VPN で社内LANへ。社内PCは最初から社内LAN。"""
    if src == "社内PC":
        return True
    ip = ipaddress.ip_address(dst)
    return any(ip in r for r in VPN_ROUTES)

def via_proxy(src, dst, is_web):
    """図1の2つ目・4つ目：社内LANからインターネットへの Web の通信だけが P を経由する。"""
    to_internet = ipaddress.ip_address(dst) not in LAN
    return enters_lan(src, dst) and to_internet and is_web

result = [no for no, s, d, web in TRAFFIC if via_proxy(s, d, web)]
print("P の検査対象：", result)

OPTIONS = {
    "ア": ["(一)", "(二)", "(三)", "(四)", "(五)"],
    "イ": ["(一)", "(二)", "(五)"],
    "ウ": ["(二)", "(三)", "(四)", "(五)"],
    "エ": ["(二)", "(三)", "(五)"],
    "オ": ["(二)", "(五)"],
    "カ": ["(五)"],
}
WHY = {no: ("P を経由" if via_proxy(s, d, w) else
            ("VPN を通らず自宅回線から直接インターネットへ（表1の範囲外）" if not enters_lan(s, d)
             else "社内LAN内の通信でインターネットへの Web の通信ではない"))
       for no, s, d, w in TRAFFIC}
correct, notes = [], {}
for mark, sel in OPTIONS.items():
    ok = sel == result
    extra = [x for x in sel if x not in result]
    miss = [x for x in result if x not in sel]
    notes[mark] = "一致" if ok else f"余分 {[(x, WHY[x]) for x in extra]}／不足 {miss}"
    if ok:
        correct.append(mark)
for k in notes: print(k, notes[k])
report(correct, notes)
