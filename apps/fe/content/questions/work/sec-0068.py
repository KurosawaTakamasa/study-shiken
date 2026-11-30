"""
sec-0068（送信元のIPアドレスを偽ったパケットを捨てる，境界のルータの入りと出のフィルタ）の確かめ用プログラム。
表1のIPアドレスの使い方・アドレス変換の対象・図1のフィルタを，標準ライブラリの ipaddress でそのまま Python に書き直し，
表2の各パケットが捨てられるかを判定して，解答群のうち正解の「ア」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの誤解（未使用の範囲を見落とす，検証LANも変換されると考える，
B社の範囲を区別しない，出のパケットを変換の前で判定する）から出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

from ipaddress import ip_address, ip_network

PRIVATE = [ip_network("10.0.0.0/8"), ip_network("172.16.0.0/12"), ip_network("192.168.0.0/16")]
# 表1：A社のIPアドレスの使い方
A_USE = ip_network("203.0.113.0/27")
B_USE = ip_network("203.0.113.32/28")
UNUSED = ip_network("203.0.113.48/28")
# アドレス変換：社内LANだけが対象
NAT_SRC = [ip_network("10.1.0.0/16")]
NAT_TO = ip_address("203.0.113.10")

# 表2：ルータRを通るパケット（項番：向き，送信元（変換の前））
PACKETS = {
    "(一)": ("入り", "203.0.113.40"),
    "(二)": ("入り", "203.0.113.12"),
    "(三)": ("入り", "192.168.5.9"),
    "(四)": ("出", "10.1.3.4"),
    "(五)": ("出", "10.2.0.8"),
    "(六)": ("出", "203.0.113.22"),
    "(七)": ("出", "203.0.113.35"),
    "(八)": ("入り", "203.0.113.50"),
}


def inside(addr, nets):
    return any(addr in n for n in nets)


def dropped(direction, src, forget_unused=False, nat_all_private=False, whole_block_is_a=False, before_nat=False):
    addr = ip_address(src)
    a_ranges = [ip_network("203.0.113.0/26")] if whole_block_is_a else [A_USE]
    if direction == "入り":
        bad = PRIVATE + a_ranges + ([] if forget_unused else [UNUSED])  # 図1の(1)・(2)
        return inside(addr, bad)
    nat_src = PRIVATE if nat_all_private else NAT_SRC
    if not before_nat and inside(addr, nat_src):
        addr = NAT_TO  # アドレス変換の後で判定する
    return not inside(addr, a_ranges)


def answer_set(**kw):
    return "，".join(k for k, (d, s) in PACKETS.items() if dropped(d, s, **kw))


CHOICES = {
    "ア": "(二)，(三)，(五)，(七)，(八)",
    "イ": "(二)，(三)，(五)，(七)",
    "ウ": "(二)，(三)，(七)，(八)",
    "エ": "(一)，(二)，(三)，(五)，(八)",
    "オ": "(二)，(三)，(四)，(五)，(七)，(八)",
}
answer = answer_set()
assert [k for k, v in CHOICES.items() if v == answer] == ["ア"]
assert answer_set(forget_unused=True) == CHOICES["イ"]  # 未使用の範囲を見落とした
assert answer_set(nat_all_private=True) == CHOICES["ウ"]  # 検証LANも変換されると考えた
assert answer_set(whole_block_is_a=True) == CHOICES["エ"]  # B社の範囲を区別しなかった
assert answer_set(before_nat=True) == CHOICES["オ"]  # 出のパケットを変換の前で判定した
