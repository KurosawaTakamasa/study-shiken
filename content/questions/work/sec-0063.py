"""
sec-0063（検査用の中継サーバを通らずに，Webサーバへ直接届いてしまう通信）の確かめ。
表1（DNS に登録した名前）・図1（構成とファイアウォールのルール）・表2（調べた通信）をデータにして，
「検査を受けずに Webサーバ W に届く通信」と，対策の案ごとに「その後も検査を受けずに W に届く通信」を求め，
解答群のうち正解の組合せだけが一致することを確かめます。
"""
R_IP, W_IP = "203.0.113.10", "203.0.113.20"
DNS = {"www.kagu-a.example": R_IP, "origin.kagu-a.example": W_IP}  # 表1

# 表2：項番, 送信元, 接続先（名前か IP アドレス）
COMMS = [
    ("(一)", "利用者", "www.kagu-a.example"),
    ("(二)", "第三者", "origin.kagu-a.example"),
    ("(三)", "第三者", W_IP),
    ("(四)", "第三者", R_IP),
]


def resolve(dest, dns):
    if dest in DNS:  # 名前で指定したとき（名前を変えた後は，古い名前は引けない）
        return dns.get(dest)
    return dest  # IP アドレスを直接指定したとき


def path(dest, dns, fw_only_r=False):
    """('inspected' | 'uninspected' | 'unreachable')"""
    ip = resolve(dest, dns)
    if ip == R_IP:
        return "inspected"  # R が検査してから，攻撃でないものを W に転送する（送信元は R）
    if ip == W_IP:
        return "unreachable" if fw_only_r else "uninspected"  # 送信元がインターネット上の機器
    return "unreachable"


def uninspected(dns=DNS, fw_only_r=False):
    return [no for no, _, dest in COMMS if path(dest, dns, fw_only_r) == "uninspected"]


A = uninspected()
assert A == ["(二)", "(三)"]

MEASURES = {
    "FW": dict(fw_only_r=True),  # ファイアウォールの送信元を R に限る
    "R_RULE": dict(),  # R の検査のルールを厳しくする（R を通らない通信には効かない）
    "RENAME": dict(dns={"www.kagu-a.example": R_IP, "admin-x7.kagu-a.example": W_IP}),  # 名前を変える
}
prevents = {k: uninspected(**v) == [] for k, v in MEASURES.items()}
assert prevents == {"FW": True, "R_RULE": False, "RENAME": False}
# 名前を変えても，IP アドレスを直接指定した(三)は届く
assert uninspected(**MEASURES["RENAME"]) == ["(三)"]
# ファイアウォールの対策の後も，利用者の通常の通信(一)は R 経由で届く
assert path("www.kagu-a.example", DNS, fw_only_r=True) == "inspected"

CHOICES = {
    "ア": (["(二)", "(三)"], "R_RULE"),
    "イ": (["(三)"], "FW"),
    "ウ": (["(二)", "(三)"], "FW"),
    "エ": (["(二)", "(三)"], "RENAME"),
    "オ": (["(一)", "(二)", "(三)"], "FW"),
    "カ": (["(二)"], "RENAME"),
}
hit = [k for k, (a, b) in CHOICES.items() if a == A and prevents[b]]
print(A, prevents, hit)
assert hit == ["ウ"]
