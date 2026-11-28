# sec-0047：ルータRのポート転送と，インターネットから利用できてしまう機器
from pseudo import report

# 表1：(外側のポート, 転送先IP, 転送先ポート, 登録方法)
FORWARD = [
    (443, "192.168.1.10", 443, "手作業"),
    (5000, "192.168.1.20", 5000, "手作業"),
    (8080, "192.168.1.40", 8080, "手作業"),
    (50554, "192.168.1.30", 554, "自動"),
]
# 表2：IP → (機器名, 待ち受けポートの集合, 認証の設定)
DEVICES = {
    "192.168.1.10": ("予約用のサーバ", {443}, "変更済み"),
    "192.168.1.20": ("NAS", {5000}, "初期パスワードのまま"),
    "192.168.1.30": ("ネットワークカメラ", {80, 554}, "認証なし"),
    "192.168.1.40": ("複合機", {80}, "初期パスワードのまま"),
    "192.168.1.50": ("無線LANアクセスポイント", {80}, "初期パスワードのまま"),
}

def exposed(auto_enabled):
    # 図1：転送の表の項目だけが経路。自動追加を無効にすると「自動」の項目は削除される
    rules = [r for r in FORWARD if auto_enabled or r[3] != "自動"]
    result = set()
    for _, ip, port, _ in rules:
        name, listen, auth = DEVICES[ip]
        if port in listen and auth in ("初期パスワードのまま", "認証なし"):   # 待ち受けていれば届き，認証が弱ければ利用できる
            result.add(name)
    return result

A, B = exposed(True), exposed(False)
S = lambda t: set() if t == "なし" else set(t.split("，"))
OPTIONS = {
    "ア": ("NAS", "NAS"),
    "イ": ("NAS，ネットワークカメラ", "なし"),
    "ウ": ("NAS，ネットワークカメラ", "NAS"),
    "エ": ("NAS，ネットワークカメラ，複合機", "NAS，複合機"),
    "オ": ("NAS，ネットワークカメラ，予約用のサーバ", "NAS，予約用のサーバ"),
    "カ": ("NAS，ネットワークカメラ，複合機，無線LANアクセスポイント", "NAS，複合機，無線LANアクセスポイント"),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = S(a) == A and S(b) == B
    notes[mark] = f"判定 a={sorted(A)} b={sorted(B)}；選択肢 a={a} b={b} → {'一致' if ok else '不一致'}（複合機は8080で待ち受けていない，予約用のサーバは変更済み，無線LANAPは転送の項目なし）"
    if ok:
        correct.append(mark)
report(correct, notes)
