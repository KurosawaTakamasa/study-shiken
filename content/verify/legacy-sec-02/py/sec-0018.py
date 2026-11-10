"""
sec-0018：公衆無線LANの利用とVPN（ルールで低減できるリスクを選ぶ）

■ 問題の要約
  公衆無線LANを使うときは、社内とのVPNを確立してから業務システムを使うルール。
  VPNは「ノートPCと社内のVPN装置との間の通信を暗号化する」（問題文）。このルールで低減できるリスクを選ぶ。

■ 確かめ方
  問題文の VPN の効果（通信経路上のデータの暗号化）をデータにし、各選択肢のリスクが
  「どこで・何が」起きるものかを書き写す。VPN の効果がそのリスクの発生場所に届くかを関数で判定する。
"""
from pseudo import report

# 問題文「ノートPCと社内ネットワークのVPN装置との間の通信が暗号化される」
VPN_PROTECTS = {"where": "通信経路", "what": "通信の内容の盗聴"}

OPTIONS = {
    "ア": {"text": "画面ののぞき見", "where": "画面", "what": "画面表示の盗み見"},
    "イ": {"text": "拾ったUSBメモリでマルウェア感染", "where": "端末", "what": "マルウェア感染"},
    "ウ": {"text": "ノートPCの盗難", "where": "物理", "what": "盗難"},
    "エ": {"text": "パスワード推測による不正ログイン", "where": "認証", "what": "推測による不正ログイン"},
    "オ": {"text": "偽のアクセスポイント経由で通信を盗聴", "where": "通信経路", "what": "通信の内容の盗聴"},
}

def reduced_by_vpn(risk):
    # 暗号化は通信経路を流れる内容にだけ効く。偽APを経由しても、中身は暗号文なので読めない
    return risk["where"] == VPN_PROTECTS["where"] and risk["what"] == VPN_PROTECTS["what"]

correct, notes = [], {}
for mark, r in OPTIONS.items():
    ok = reduced_by_vpn(r)
    notes[mark] = (f"{r['text']}：通信経路の盗聴は、VPNの暗号化で中身が読めなくなる → 低減できる" if ok else
                   f"{r['text']}：発生する場所が「{r['where']}」で、通信の暗号化では防げない")
    if ok:
        correct.append(mark)
report(correct, notes)
