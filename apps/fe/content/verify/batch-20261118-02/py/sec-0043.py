# sec-0043：プロキシサーバPのWebフィルタリング・ウイルス検査の対象になる通信
from ipaddress import ip_address, ip_network
from pseudo import report

# 表1：VPNを通す宛先
VPN_DEST = [ip_network("10.1.0.0/16"), ip_network("203.0.113.0/24")]
LAN = ip_network("10.1.0.0/16")

# 表2：(項番, 送信元, 宛先IP, Webの通信か)
COMMS = {
    "(一)": ("在宅PC", "10.1.2.5", False),     # ファイルサーバF：社内LAN内、インターネットへのWebではない
    "(二)": ("在宅PC", "203.0.113.20", True),  # クラウドサービスC：表1にある→VPN経由
    "(三)": ("在宅PC", "198.51.100.8", True),  # 配信サーバ：表1にない→直接インターネット
    "(四)": ("在宅PC", "192.0.2.30", True),    # 取引先：表1にない→直接
    "(五)": ("社内PC", "192.0.2.30", True),    # 社内PC：社内LANからのWebは全てP経由
}

def via_proxy(src, dst, web):
    ip = ip_address(dst)
    if src == "在宅PC":
        # 図1 3つ目：表1の範囲に含まれるときだけVPNを通って社内LANに入る
        if not any(ip in n for n in VPN_DEST):
            return False
    # 図1 2つ目・4つ目：社内LAN（VPNで入った通信を含む）からインターネットへのWebの通信はP経由
    return web and ip not in LAN

target = [k for k, v in COMMS.items() if via_proxy(*v)]
print("P の対象:", target)
OPTIONS = {"ア": ["(二)", "(五)"], "イ": ["(五)"], "ウ": ["(一)", "(二)", "(五)"],
           "エ": ["(二)", "(三)", "(五)"], "オ": ["(二)", "(三)", "(四)", "(五)"],
           "カ": ["(一)", "(二)", "(三)", "(四)", "(五)"]}
correct = [m for m, s in OPTIONS.items() if s == target]
notes = {m: f"{s}：判定結果 {target} と{'一致' if s == target else '不一致'}" for m, s in OPTIONS.items()}
report(correct, notes)
