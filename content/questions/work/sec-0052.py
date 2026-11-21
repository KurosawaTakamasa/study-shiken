"""
sec-0052（メールサーバの中継の制限：第三者による中継の防止）の確かめ。
表1（変更後の中継のルール）と表2（届いたメール）をデータにして，変更後のルールで受け付けられ，
A社以外のドメインへ中継されるメールのうち，接続元がA社のネットワークでないもの（第三者による中継）を求め，
解答群のうち正解の組合せだけが一致すること，誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます。
（トレース表はないので，何も print しません。）
"""
import ipaddress

OWN_DOMAIN = "a-sha.example.jp"


def ip(s):
    return ipaddress.ip_address(s)


def in_range(addr, lo, hi):
    return ip(lo) <= ip(addr) <= ip(hi)


# 図1：A社が実際に使っているアドレス（本社と支店）
A_NETWORKS = [("203.0.113.0", "203.0.113.63"), ("203.0.113.192", "203.0.113.255")]
# 表1：ルール1の接続元の範囲（変更前・変更後）
BEFORE = [("203.0.113.0", "203.0.113.63")]
AFTER = [("203.0.113.0", "203.0.113.255")]

# 表2：項番 → (接続元のIPアドレス, 送信者のメールアドレス, 宛先のドメイン)
MAILS = {
    "(一)": ("203.0.113.200", "tanaka@a-sha.example.jp", "b-sha.example.com"),
    "(二)": ("203.0.113.100", "info@a-sha.example.jp", "c-sha.example.net"),
    "(三)": ("198.51.100.7", "sales@b-sha.example.com", "a-sha.example.jp"),
    "(四)": ("198.51.100.20", "soumu@a-sha.example.jp", "d-sha.example.org"),
    "(五)": ("203.0.113.150", "user@e-sha.example.com", "f-sha.example.com"),
}


def accepted(src, dest, rule1):
    """表1のルールを上から順に調べ，受け付けるかどうかを返す"""
    if any(in_range(src, lo, hi) for lo, hi in rule1):  # ルール1：宛先にかかわらず受け付ける
        return True
    if dest == OWN_DOMAIN:  # ルール2：宛先が自社のドメインなら受け付ける
        return True
    return False  # ルール3：それ以外は拒否する


def is_a(src):
    return any(in_range(src, lo, hi) for lo, hi in A_NETWORKS)


def abused(rule1):
    """第三者による中継：受け付けられ，自社以外へ中継され，接続元がA社のネットワークでない"""
    return [k for k, (src, _, dest) in MAILS.items() if accepted(src, dest, rule1) and dest != OWN_DOMAIN and not is_a(src)]


CHOICES = {
    "ア": ["(一)", "(二)", "(五)"],
    "イ": ["(五)"],
    "ウ": ["(二)", "(四)", "(五)"],
    "エ": ["(二)", "(五)"],
    "オ": ["(二)", "(三)", "(五)"],
    "カ": ["(一)", "(二)", "(三)", "(五)"],
}

answer = abused(AFTER)
assert [k for k, v in CHOICES.items() if v == answer] == ["エ"]
# 変更前のルールでは，第三者による中継は起きない（ただし支店からの送信も拒否される）
assert abused(BEFORE) == []
assert not accepted("203.0.113.200", "b-sha.example.com", BEFORE)
# 誤りの選択肢の根拠
# ア：社外への送信を全て悪用とみなす（(一)は支店からの正当な送信）
assert [k for k, (s, _, d) in MAILS.items() if accepted(s, d, AFTER) and d != OWN_DOMAIN] == ["(一)", "(二)", "(五)"]
# イ：送信者のメールアドレスが自社のものなら正当とみなす
assert [k for k in answer if not MAILS[k][1].endswith("@" + OWN_DOMAIN)] == ["(五)"]
# ウ：受け付けられるかを確かめず，接続元が社外で宛先が社外のものを全て挙げる
assert [k for k, (s, _, d) in MAILS.items() if d != OWN_DOMAIN and not is_a(s)] == ["(二)", "(四)", "(五)"]
# オ・カ：受け付けられるものを全て悪用とみなす（(三)は自社あて）
assert [k for k, (s, _, d) in MAILS.items() if accepted(s, d, AFTER)] == ["(一)", "(二)", "(三)", "(五)"]
assert not accepted("198.51.100.20", "d-sha.example.org", AFTER)  # (四)は拒否される
