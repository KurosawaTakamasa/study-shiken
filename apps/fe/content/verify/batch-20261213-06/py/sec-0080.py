# sec-0080：FW の規則（表1）と踏み台サーバJ の設定（表2）で，表3 の各試みが最後のサーバまで届くか
from pseudo import report

LAN = "社内LAN"


def fw(src, dst):
    """表1：順番の小さい方から最初に一致した規則。src は (区分, IP)"""
    zone, ip = src
    if ip == "203.0.113.50" and dst == "J":
        return True
    if zone == LAN and dst == "J":
        return True
    if src == ("J", None) and dst in ("S1", "S2"):
        return True
    if ip == "192.168.10.5" and dst == "S3":
        return True
    return False


# 表2：利用者 -> (認めるサーバ, 時間帯(開始,終了) or None=終日, 有効期限(月,日) or None)
JUMP = {
    "P": ({"S1", "S2"}, None, None),
    "Q": ({"S1"}, (9 * 60, 18 * 60), None),
    "R": ({"S2", "S3"}, None, (12, 31)),
    "T": ({"S1"}, None, (10, 31)),
}
TODAY = (11, 18)

# 接続元 -> (FW から見た区分, IP)。VPN の PC は社内LAN として扱う。自席の PC は管理用PC ではない
SRC = {
    "B社": ("インターネット", "203.0.113.50"),
    "自席": (LAN, "192.168.20.x"),
    "VPN": (LAN, "192.168.30.x"),
}
TRIES = {
    "(一)": (14 * 60, "R", "B社", ["J", "S2"]),
    "(二)": (10 * 60 + 5, "P", "自席", ["S1"]),
    "(三)": (14 * 60 + 20, "R", "B社", ["J", "S3"]),
    "(四)": (10 * 60 + 40, "Q", "自席", ["J", "S1"]),
    "(五)": (19 * 60 + 30, "Q", "自席", ["J", "S1"]),
    "(六)": (22 * 60 + 10, "P", "VPN", ["J", "S2"]),
    "(七)": (11 * 60, "T", "B社", ["J", "S1"]),
}


def attempt(when, user, frm, route):
    src = SRC[frm]
    for hop in route:
        if not fw(src, hop):
            return False, f"FW が {src[0]} → {hop} を拒否"
        if hop == "J":
            servers, hours, exp = JUMP[user]
            if exp is not None and TODAY > exp:
                return False, "踏み台サーバJ：有効期限切れ"
            if hours is not None and not (hours[0] <= when <= hours[1]):
                return False, "踏み台サーバJ：時間帯の外"
            src = ("J", None)
        else:
            if src == ("J", None) and hop not in JUMP[user][0]:
                return False, f"踏み台サーバJ：{hop} を認めていない"
    return True, "接続できた"


ok_set, why = set(), {}
for k, (w, u, f, r) in TRIES.items():
    ok, msg = attempt(w, u, f, r)
    why[k] = msg
    print(k, msg)
    if ok:
        ok_set.add(k)

OPTIONS = {
    "ア": {"(一)", "(二)", "(四)", "(六)"},
    "イ": {"(一)", "(三)", "(四)", "(六)"},
    "ウ": {"(一)", "(四)"},
    "エ": {"(一)", "(四)", "(六)"},
    "オ": {"(一)", "(四)", "(六)", "(七)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == ok_set
    notes[mark] = "一致" if ok else "; ".join(
        [f"{x} は不可（{why[x]}）" for x in sorted(s - ok_set)] + [f"{x} が抜けている" for x in sorted(ok_set - s)])
    if ok:
        correct.append(mark)
report(correct, notes)
