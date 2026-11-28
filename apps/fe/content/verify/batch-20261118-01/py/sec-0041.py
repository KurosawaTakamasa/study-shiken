# sec-0041：配布ファイルの改ざんの検知。
# 図1の前提（攻撃者が書き換えられるもの・書き換えられないもの）と、図2の各方式で
# 「顧客が比べる基準（ハッシュ値・公開鍵・パスワード）をどこから手に入れるか」を書き写し、
# 攻撃者がファイルFを置き換えたとき、顧客の確認が必ず失敗するかを判定する。
from pseudo import report

# 図1：攻撃者が自由に書き換えられる場所
ATTACKER_CAN_WRITE = {"WebサーバWのファイル", "WebサーバWのWebページ"}
# 図1：攻撃者が手を出せない場所（メール配信システム、秘密鍵の専用端末、顧客の端末）と、
#      契約時の別の手段（WebサーバWを通らない）
# 図1：ハッシュの衝突も、秘密鍵なしの署名の偽造もできない

SCHEMES = {
    "(一)": {"check": "hash", "reference_from": "WebサーバWのWebページ"},
    "(二)": {"check": "hash", "reference_from": "A社のメール配信システム"},
    "(三)": {"check": "signature", "reference_from": "契約時の別の手段", "private_key": "専用の端末"},
    "(四)": {"check": "signature", "reference_from": "WebサーバWのファイル", "private_key": "専用の端末"},
    "(五)": {"check": "zip_password", "reference_from": "WebサーバWのWebページ"},
}

def attacker_wins(s):
    """攻撃者がファイルFを置き換えても、顧客の確認が通ってしまう手があれば True"""
    ref_controlled = s["reference_from"] in ATTACKER_CAN_WRITE
    if s["check"] == "hash":
        # 偽ファイルのハッシュ値を計算し、基準の値も書き換えられれば通る。衝突は作れない
        return ref_controlled
    if s["check"] == "signature":
        # 公開鍵を差し替えられれば、自分の鍵の組で署名して通る。秘密鍵は盗めず、偽造もできない
        return ref_controlled
    if s["check"] == "zip_password":
        # 「展開できる」は改ざんの検知にならない。攻撃者は掲載されたパスワード（読める）で
        # 偽ファイルをZIPにすれば展開できる。掲載ページも書き換えられる
        return True
    raise ValueError(s)

detectable = [k for k, s in SCHEMES.items() if not attacker_wins(s)]
print("確実に検知できる方式:", detectable)

OPTIONS = {
    "ア": ["(一)", "(二)", "(三)"], "イ": ["(二)", "(三)"], "ウ": ["(二)", "(三)", "(四)"],
    "エ": ["(二)", "(三)", "(五)"], "オ": ["(三)", "(四)"], "カ": ["(三)"],
}
correct, notes = [], {}
for mark, combo in OPTIONS.items():
    ok = sorted(combo) == sorted(detectable)
    if ok: correct.append(mark)
    extra = [c for c in combo if c not in detectable]
    missing = [c for c in detectable if c not in combo]
    notes[mark] = "、".join(combo) + "：" + ("判定と一致" if ok else
        (f"検知できない {'・'.join(extra)} を含む" if extra else "") + (" " if extra and missing else "") +
        (f"検知できる {'・'.join(missing)} が抜けている" if missing else ""))
report(correct, notes)
