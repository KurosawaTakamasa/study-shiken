"""
sec-0045（証明書の連鎖をたどる検証：信頼する認証局の一覧・有効期間・失効）の確かめ。
表1（認証局の証明書）と表2（サーバ証明書）をデータにして，図1の手順どおりに検証に成功するものを求め，
解答群のうち正解の組合せだけが一致すること，誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます。
（トレース表はないので，何も print しません。）
"""
from datetime import date

TODAY = date(2026, 12, 10)
TRUSTED = {"R1", "R2"}  # 図2

# 表1：名前 → (発行者, 開始日, 終了日, 失効しているか)
CA = {
    "R1": ("R1", date(2020, 4, 1), date(2040, 3, 31), False),
    "R2": ("R2", date(2019, 7, 1), date(2039, 6, 30), False),
    "R3": ("R3", date(2021, 1, 1), date(2041, 12, 31), False),
    "M1": ("R1", date(2022, 6, 1), date(2027, 5, 31), False),
    "M2": ("R1", date(2021, 10, 1), date(2026, 9, 30), False),
    "M3": ("R2", date(2023, 2, 1), date(2028, 1, 31), True),
    "M4": ("R3", date(2024, 4, 1), date(2029, 3, 31), False),
    "M5": ("M1", date(2025, 1, 15), date(2027, 1, 14), False),
}
# 表2：項番 → (発行者, 開始日, 終了日, 失効しているか)
SERVER = {
    "(一)": ("M1", date(2026, 5, 1), date(2027, 4, 30), False),
    "(二)": ("M2", date(2026, 8, 20), date(2027, 8, 19), False),
    "(三)": ("M3", date(2026, 3, 1), date(2027, 2, 28), False),
    "(四)": ("M4", date(2026, 10, 1), date(2027, 9, 30), False),
    "(五)": ("M5", date(2026, 6, 15), date(2027, 1, 14), False),
    "(六)": ("M1", date(2025, 12, 1), date(2026, 11, 30), False),
}


def chain(cert):
    """サーバ証明書から最上位の証明書までたどった証明書の並び（手順1）"""
    out = [cert]
    issuer = cert[0]
    while True:
        c = CA[issuer]
        out.append(c)
        if c[0] == issuer:  # 発行者が自分自身なら最上位
            return out, issuer
        issuer = c[0]


def ok(cert, server_only=False, check_trust=True, check_mid_period=True):
    """検証に成功するか。引数を変えると，それぞれの取り違えになる"""
    certs, root = chain(cert)
    if server_only:
        certs = [cert]
    elif check_trust and root not in TRUSTED:
        return False
    for i, (_, start, end, revoked) in enumerate(certs):
        if (check_mid_period or i == 0) and not (start <= TODAY <= end):
            return False
        if revoked:
            return False
    return True


def result(**kw):
    return "，".join(k for k, v in SERVER.items() if ok(v, **kw))


CORRECT = result()
assert CORRECT == "(一)，(五)"

CHOICES = {
    "ア": "(一)，(五)",
    "イ": "(一)",
    "ウ": "(一)，(二)，(五)",
    "エ": "(一)，(三)，(五)",
    "オ": "(一)，(四)，(五)",
    "カ": "(一)，(二)，(三)，(四)，(五)",
}
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ア"]
assert result(server_only=True) == CHOICES["カ"]  # サーバ証明書だけを見た
assert result(check_mid_period=False) == CHOICES["ウ"]  # 中間の証明書の期限切れを見落とした
assert result(check_trust=False) == CHOICES["オ"]  # 一覧にない最上位の証明書を認めた
