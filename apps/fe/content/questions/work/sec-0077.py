"""
sec-0077（宛先ごとの公開鍵で共通鍵を暗号化して送る電子メールで，複数の宛先・後からの転送・退職者の鍵の扱いから，
本文を読める人を判断する）の確かめ用プログラム。
図1のしくみと表1〜表4をデータにし，11月20日の時点でメール M1 の本文を読める人を求めて，
解答群のうち正解の「ウ」だけと一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落とし（回収したカードの持ち主を数える，自動転送を手動の転送と同じに扱う，
別のメールの転送先を数える，送信者を数え忘れる）から出る答えであることも確かめます。
（トレース表はないので，何も print しません）
"""

TODAY = (11, 20)

# 表1：利用者と，IC カード（秘密鍵）の状態。True は本人が持っている
HAS_OWN_CARD = {
    "B氏": True,
    "C氏": True,
    "D氏": False,  # 11月10日に退職し，カードは回収された
    "E氏": True,
    "F氏": True,
    "G氏": True,
    "H氏": True,
    "K氏": True,
}

# 表2：メールの送信の記録（項番，操作，送信者，To，Cc，もとにしたメールの項番）
MAILS = [
    (1, "新規", "B氏", ["C氏"], ["D氏"], None),  # M1
    (2, "自動転送", "C氏", ["E氏"], [], 1),
    (3, "手動の転送", "C氏", ["F氏"], [], 1),
    (4, "新規", "C氏", ["B氏"], ["F氏"], None),  # M2
    (5, "手動の転送", "F氏", ["K氏"], [], 4),
]

# 表3：メールボックスの代理アクセス（メールボックスの持ち主 → 許された利用者）
DELEGATE = {"B氏": ["H氏"], "D氏": ["G氏"]}

# 表4：回収したカードの利用の申請（申請者，対象のカードの持ち主，結果，利用できる期間）
CARD_REQUESTS = [
    ("G氏", "D氏", "承認", ((11, 13), (11, 30))),
    ("K氏", "D氏", "却下", None),
]


def readers(
    retired_keeps_card=False,
    auto_forward_reencrypts=False,
    any_forward_counts=False,
    forget_sender=False,
):
    """11月20日の時点で M1 の本文を読める人の集合を返す。引数は，読み落としを一つずつ再現するためのもの"""
    # 1. M1 の本文を含むメールごとに，「共通鍵を自分の公開鍵で暗号化してもらった人」を集める
    key_holders = set()  # 自分の秘密鍵で復号できるメールを受け取った（又は送った）人
    contains_m1 = {1}
    for no, kind, sender, to, cc, origin in MAILS:
        if origin is not None:
            if origin in contains_m1 or any_forward_counts:
                contains_m1.add(no)
            else:
                continue
        elif no != 1:
            continue
        if kind == "自動転送" and not auto_forward_reencrypts:
            # 暗号化されたまま転送される。添えてある共通鍵は元の宛先・送信者の公開鍵で暗号化したものだけ
            continue
        key_holders.update(to)
        key_holders.update(cc)
        if not forget_sender:
            key_holders.add(sender)
    # 2. 自分のカードを持っている人だけが，自分の秘密鍵を使える
    result = {p for p in key_holders if HAS_OWN_CARD[p] or retired_keeps_card}
    # 3. 回収したカードを借りた人は，そのカードの持ち主のメールボックスに代理アクセスできれば読める
    for who, owner, outcome, period in CARD_REQUESTS:
        if outcome == "承認" and period[0] <= TODAY <= period[1]:
            if owner in key_holders and who in DELEGATE.get(owner, []):
                result.add(who)
    # 代理アクセスだけ（H氏）では，自分のカードで復号することになるので読めない
    return result


def fmt(people):
    return "，".join(sorted(people))


CHOICES = {
    "ア": "B氏，C氏，D氏，F氏，G氏",
    "イ": "B氏，C氏，E氏，F氏，G氏",
    "ウ": "B氏，C氏，F氏，G氏",
    "エ": "B氏，C氏，F氏，G氏，K氏",
    "オ": "C氏，F氏，G氏",
}
answer = fmt(readers())
assert [k for k, v in CHOICES.items() if v == answer] == ["ウ"]
assert fmt(readers(retired_keeps_card=True)) == CHOICES["ア"]  # 退職して回収されたカードの持ち主を数えた
assert fmt(readers(auto_forward_reencrypts=True)) == CHOICES["イ"]  # 自動転送でも暗号化し直すと考えた
assert fmt(readers(any_forward_counts=True)) == CHOICES["エ"]  # 別のメール（M2）の転送先を数えた
assert fmt(readers(forget_sender=True)) == CHOICES["オ"]  # 送信者自身の公開鍵でも暗号化することを読み落とした
