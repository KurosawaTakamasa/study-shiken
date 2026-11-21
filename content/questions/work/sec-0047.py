"""
sec-0047（ルータのポート転送の設定と，インターネットから届いてしまう社内の機器）の確かめ。
表1（転送の表）と表2（社内の機器）をデータにして，図1の決まりどおりに
「第三者が利用できてしまう機器」を求め，解答群のうち正解の組合せだけが一致することを確かめます。
"""
# 表1：項番, 外側のポート番号, 転送先のIPアドレス, 転送先のポート番号, 登録方法
FORWARD = [
    (1, 443, "192.168.1.10", 443, "手作業"),
    (2, 5000, "192.168.1.20", 5000, "手作業"),
    (3, 8080, "192.168.1.40", 8080, "手作業"),
    (4, 50554, "192.168.1.30", 554, "自動"),
]
# 表2：機器, IPアドレス, 待ち受けているポート番号, 認証の設定
DEVICES = [
    ("予約用のサーバ", "192.168.1.10", {443}, "変更済み"),
    ("NAS", "192.168.1.20", {5000}, "初期パスワードのまま"),
    ("ネットワークカメラ", "192.168.1.30", {80, 554}, "認証なし"),
    ("複合機", "192.168.1.40", {80}, "初期パスワードのまま"),
    ("無線LANアクセスポイント", "192.168.1.50", {80}, "初期パスワードのまま"),
]
ORDER = ["NAS", "ネットワークカメラ", "複合機", "予約用のサーバ", "無線LANアクセスポイント"]  # 解答群での並び順


def usable(forward, check_listen=True, check_forward=True, check_auth=True):
    """第三者が利用できてしまう機器。check_* を False にすると，その確認を省いた取り違えになる"""
    names = []
    for name, ip, ports, auth in DEVICES:
        if check_forward:
            reach = any(dst == ip and (dport in ports or not check_listen) for _, _, dst, dport, _ in forward)
        else:
            reach = True
        weak = auth in ("初期パスワードのまま", "認証なし") or not check_auth
        if reach and weak:
            names.append(name)
    return "，".join(sorted(names, key=ORDER.index)) or "なし"


MANUAL = [f for f in FORWARD if f[4] == "手作業"]  # 自動追加機能を無効にした後の表
a, b = usable(FORWARD), usable(MANUAL)
assert (a, b) == ("NAS，ネットワークカメラ", "NAS")

CHOICES = {
    "ア": ("NAS", "NAS"),
    "イ": ("NAS，ネットワークカメラ", "なし"),
    "ウ": ("NAS，ネットワークカメラ", "NAS"),
    "エ": ("NAS，ネットワークカメラ，複合機", "NAS，複合機"),
    "オ": ("NAS，ネットワークカメラ，予約用のサーバ", "NAS，予約用のサーバ"),
    "カ": ("NAS，ネットワークカメラ，複合機，無線LANアクセスポイント", "NAS，複合機，無線LANアクセスポイント"),
}
# 誤りの選択肢がどの取り違えから来るか
assert (usable(MANUAL), usable(MANUAL)) == CHOICES["ア"]  # 自動で追加された項目を見落とす
assert (usable(FORWARD, check_listen=False), usable(MANUAL, check_listen=False)) == CHOICES["エ"]  # 待ち受けていないポートへの転送を届くとみなす
assert (usable(FORWARD, check_auth=False), usable(MANUAL, check_auth=False)) == ("NAS，ネットワークカメラ，予約用のサーバ", "NAS，予約用のサーバ")  # 認証の設定を確かめずに，通信が届く機器を全て挙げる
# 転送の有無を確かめずに，認証の弱い機器を全て挙げる（カの a）
assert usable(FORWARD, check_forward=False) == CHOICES["カ"][0]
hit = [k for k, v in CHOICES.items() if v == (a, b)]
print(a, "/", b, hit)
assert hit == ["ウ"]
