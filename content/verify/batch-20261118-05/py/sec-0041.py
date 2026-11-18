"""
sec-0041 の検証：図1の前提（攻撃者ができること）と図2の方式(一)〜(五)をデータにし、
「攻撃者がファイルFを置き換えても、顧客の確認が通ってしまう手」があるかを方式ごとに調べる。
置き換えた上で確認を通す手が1つでもあれば、その方式は「確実に検知できる」とは言えない。
"""
from pseudo import report

# 図1の前提：攻撃者が自由にできる（書き換えられる）もの
#   「WebサーバW上のファイルとWebページを，自由に書き換えることができる」
ATTACKER_CAN_WRITE = {"Wのファイル", "Wのページ"}
#   「メール配信システム，秘密鍵を保管する専用の端末，顧客の端末には手を出すことができない」
#   「A社を装ったメール…を顧客に送ることはできない」→ メールで届く値は書き換えられない
#   「ハッシュの衝突も，秘密鍵なしの正しい署名もできない」
#   顧客は手順を必ず守る

# 方式ごとに「確認に使う情報（照合の基準）」がどこから来るか、と確認の種類
METHODS = {
    "一": {"check": "hash",      "ref_from": "Wのページ"},     # 掲載されたハッシュ値
    "二": {"check": "hash",      "ref_from": "メール"},        # A社のメールで届いたハッシュ値
    "三": {"check": "signature", "ref_from": "契約時の別手段"},  # 別の手段で受け取った公開鍵
    "四": {"check": "signature", "ref_from": "Wのファイル"},    # Wからダウンロードした公開鍵
    "五": {"check": "zip",       "ref_from": "Wのページ"},     # 掲載されたパスワードで展開できるか
}


def attacker_can_pass(method):
    """
    攻撃者がファイルFをマルウェアMに置き換えたうえで、顧客の確認を通せるかを調べる。
    通せる場合は、その手（説明）を返す。通せない場合は None。
    """
    ref = method["ref_from"]
    if method["check"] == "hash":
        # 衝突は作れないので、Mのハッシュ値は元の値と違う。
        # 通すには、照合の基準（掲載値・メールの値）をMのハッシュ値に書き換えるしかない
        if ref in ATTACKER_CAN_WRITE:
            return f"{ref}のハッシュ値をMのハッシュ値に書き換えれば一致してしまう"
        return None
    if method["check"] == "signature":
        # A社の秘密鍵なしにA社の公開鍵で通る署名は作れない。
        # 通すには、攻撃者が自分の鍵ペアを作り、顧客が使う公開鍵を自分のものにすり替えるしかない
        if ref in ATTACKER_CAN_WRITE:
            return f"{ref}の公開鍵を攻撃者の公開鍵に替え、Mに攻撃者の秘密鍵で署名すれば検証が通る"
        return None
    if method["check"] == "zip":
        # ZIP の展開は改ざんの検知ではない。攻撃者はMを同じ（または新しい）パスワードで
        # ZIP にすればよく、パスワードもWのページにあるので書き換えられる
        return "MをWのページに載ったパスワードでZIPにすれば展開できてしまう（そもそも真正性の確認ではない）"
    raise ValueError(method)


results = {name: attacker_can_pass(m) for name, m in METHODS.items()}
detectable = {name for name, r in results.items() if r is None}
print("確実に検知できる方式:", sorted(detectable))

OPTIONS = {
    "ア": {"一", "二", "三"},
    "イ": {"二", "三"},
    "ウ": {"二", "三", "四"},
    "エ": {"二", "三", "五"},
    "オ": {"三", "四"},
    "カ": {"三"},
}

correct, notes = [], {}
for mark, combo in OPTIONS.items():
    ok = combo == detectable
    if ok:
        correct.append(mark)
        notes[mark] = "検知できる方式の集合 {(二),(三)} と一致"
    else:
        extra = sorted(combo - detectable)
        missing = sorted(detectable - combo)
        parts = []
        for e in extra:
            parts.append(f"({e})は検知できない：{results[e]}")
        for m in missing:
            parts.append(f"({m})が抜けている（攻撃者は基準を書き換えられない）")
        notes[mark] = "／".join(parts)

for name, r in results.items():
    print(f"({name})", "検知できる" if r is None else f"検知できない：{r}")
report(correct, notes)
