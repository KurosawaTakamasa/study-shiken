# sec-0047：ルータRの転送の表と機器の表から、第三者が利用できる機器を判定する。
from pseudo import report

MARKS = ["ア", "イ", "ウ", "エ", "オ", "カ"]
# 表1：外側のポート番号, 転送先IP, 転送先ポート, 登録方法
FWD = [(443, "192.168.1.10", 443, "手作業"), (5000, "192.168.1.20", 5000, "手作業"),
       (8080, "192.168.1.40", 8080, "手作業"), (50554, "192.168.1.30", 554, "自動")]
# 表2：機器, IP, 待ち受けポート, 認証の設定
DEV = [("予約用のサーバ", "192.168.1.10", {443}, "変更済み"), ("NAS", "192.168.1.20", {5000}, "初期パスワードのまま"),
       ("ネットワークカメラ", "192.168.1.30", {80, 554}, "認証なし"), ("複合機", "192.168.1.40", {80}, "初期パスワードのまま"),
       ("無線LANアクセスポイント", "192.168.1.50", {80}, "初期パスワードのまま")]
ORDER = [d[0] for d in DEV]

def exposed(auto_enabled):
    # 図1：転送の表の項目で転送され、機器がそのポートで待ち受けていれば届く。認証が変更済みでなければ利用できる。
    rows = [r for r in FWD if auto_enabled or r[3] == "手作業"]
    res = set()
    for _, ip, port, _ in rows:
        for name, dip, ports, auth in DEV:
            if dip == ip and port in ports and auth in ("初期パスワードのまま", "認証なし"):
                res.add(name)
    return res

ROWS = [("NAS", "NAS"), ("NAS，ネットワークカメラ，複合機", "NAS，複合機"), ("NAS，ネットワークカメラ", "なし"),
        ("NAS，ネットワークカメラ", "NAS"), ("NAS，ネットワークカメラ，予約用のサーバ", "NAS，予約用のサーバ"),
        ("NAS，ネットワークカメラ，複合機，無線LANアクセスポイント", "NAS，複合機，無線LANアクセスポイント")]
def parse(s): return set() if s == "なし" else set(s.split("，"))

a_true, b_true = exposed(True), exposed(False)
correct, notes = [], {}
for mark, (a, b) in zip(MARKS, ROWS):
    ok = parse(a) == a_true and parse(b) == b_true
    notes[mark] = f"判定 a={sorted(a_true, key=ORDER.index)}, b={sorted(b_true, key=ORDER.index)}／解答群 a={a}, b={b}"
    if ok:
        correct.append(mark)
# 根拠：複合機は 8080 に転送されるが 80 しか待ち受けていない（図1の2つ目の点）。予約用のサーバは変更済み。無線LAN AP は転送の項目がない。
report(correct, notes)
