"""
sec-0080（社外から社内のサーバを遠隔で操作するときの，中継用のサーバ（踏み台）を経由する接続の経路と，
接続の規則の表に照らした可否）の確かめ用プログラム。
表1（ファイアウォールの規則），表2（踏み台サーバの利用者の設定），表3（接続の試み）をデータにし，
接続の経路の区間ごとにファイアウォールの規則を上から順に調べ，踏み台サーバでの利用者の検査も行って，
最後のサーバまで接続できる試みが，解答群のうち正解の「エ」だけと一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落とし（社内LAN からサーバへ直接つなげると考える，踏み台サーバの設定だけを見る，
VPN で接続した PC をインターネットからの接続と考える，有効期限を見落とす）から出る答えであることも確かめます。
（トレース表はないので，何も print しません）
"""

TODAY = (11, 18)

# 表1：ファイアウォールの規則（順番，送信元，宛先，処理）。プロトコルは，規則1〜4が SSH，規則5が全て
FW_RULES = [
    (1, {"B社の事務所"}, {"J"}, "許可"),
    (2, {"社内LAN"}, {"J"}, "許可"),
    (3, {"J"}, {"S1", "S2"}, "許可"),
    (4, {"管理用PC"}, {"S3"}, "許可"),
    (5, None, None, "拒否"),
]

# 表2：踏み台サーバの利用者の設定（接続できるサーバ，利用できる時間帯（時），有効期限）
USERS = {
    "P氏": ({"S1", "S2"}, (0, 24), None),
    "Q氏": ({"S1"}, (9, 18), None),
    "R氏": ({"S2", "S3"}, (0, 24), (12, 31)),
    "T氏": ({"S1"}, (0, 24), (10, 31)),
}

# 表3：接続の試み（時刻（時，分），利用者，接続元，経路）
TRIES = {
    "(一)": ((14, 0), "R氏", "B社の事務所", ["J", "S2"]),
    "(二)": ((10, 5), "P氏", "社内LAN", ["S1"]),
    "(三)": ((14, 20), "R氏", "B社の事務所", ["J", "S3"]),
    "(四)": ((10, 40), "Q氏", "社内LAN", ["J", "S1"]),
    "(五)": ((19, 30), "Q氏", "社内LAN", ["J", "S1"]),
    "(六)": ((22, 10), "P氏", "VPN", ["J", "S2"]),
    "(七)": ((11, 0), "T氏", "B社の事務所", ["J", "S1"]),
}


def fw_allows(src, dst, lan_direct=False):
    """ファイアウォールの規則を上から順に調べ，最初に一致した規則の処理が許可かどうかを返す"""
    if lan_direct and src == "社内LAN" and dst in {"S1", "S2", "S3"}:
        return True  # 読み落とし：社内LAN の PC はサーバへ直接つなげると考えた
    for _, sources, dests, action in FW_RULES:
        if (sources is None or src in sources) and (dests is None or dst in dests):
            return action == "許可"
    raise AssertionError("どの規則にも一致しない")


def succeeds(when, user, origin, route, lan_direct=False, vpn_is_internet=False, ignore_expiry=False):
    """接続の試みが，最後のサーバまで成功するかどうかを返す。後ろの引数は，読み落としを一つずつ再現するためのもの"""
    # VPN で接続した PC は，社内LAN の PC として扱う
    src = origin
    if origin == "VPN":
        src = "インターネット" if vpn_is_internet else "社内LAN"
    for hop in route:
        if not fw_allows(src, hop, lan_direct):
            return False
        if hop == "J":
            servers, (start, end), expiry = USERS[user]
            if expiry is not None and TODAY > expiry and not ignore_expiry:
                return False
            minutes = when[0] * 60 + when[1]
            if not (start * 60 <= minutes < end * 60):
                return False
        elif src == "J":
            # 踏み台サーバから先は，利用者ごとに設定したサーバにだけ接続できる
            if hop not in USERS[user][0]:
                return False
        src = hop
    return True


def result(**kw):
    return "，".join(no for no, v in TRIES.items() if succeeds(*v, **kw))


CHOICES = {
    "ア": "(一)，(二)，(四)，(六)",
    "イ": "(一)，(三)，(四)，(六)",
    "ウ": "(一)，(四)",
    "エ": "(一)，(四)，(六)",
    "オ": "(一)，(四)，(六)，(七)",
}
answer = result()
assert [k for k, v in CHOICES.items() if v == answer] == ["エ"]
assert result(lan_direct=True) == CHOICES["ア"]  # 社内LAN の PC からサーバへ直接つなげると考えた
assert result(vpn_is_internet=True) == CHOICES["ウ"]  # VPN で接続した PC を，インターネットからの接続と考えた
assert result(ignore_expiry=True) == CHOICES["オ"]  # T氏の有効期限（10月31日）を見落とした


def result_fw_skip_last_hop():
    """読み落とし：踏み台サーバから先は，表2の設定だけで決まると考えた（踏み台サーバ → サーバの区間で表1を調べない）"""
    hit = []
    for no, (when, user, origin, route) in TRIES.items():
        if route[0] != "J":
            ok = succeeds(when, user, origin, route)
        else:
            ok = succeeds(when, user, origin, ["J"]) and route[1] in USERS[user][0]
        if ok:
            hit.append(no)
    return "，".join(hit)


assert result_fw_skip_last_hop() == CHOICES["イ"]  # 踏み台サーバから先の区間で，ファイアウォールの規則を調べなかった
