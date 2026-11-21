# sec-0045：証明書の連鎖の検証。表1・表2と図1の手順を Python のデータと関数に書き写して判定する。
from datetime import date
from pseudo import report

D = date(2026, 12, 10)          # 検証日（接続した日）
def p(s): return date.fromisoformat(s)

# 表1 認証局の証明書：名前 → (発行者, 開始, 終了, 失効)
CA = {
    "R1": ("R1", "2020-04-01", "2040-03-31", False),
    "R2": ("R2", "2019-07-01", "2039-06-30", False),
    "R3": ("R3", "2021-01-01", "2041-12-31", False),
    "M1": ("R1", "2022-06-01", "2027-05-31", False),
    "M2": ("R1", "2021-10-01", "2026-09-30", False),
    "M3": ("R2", "2023-02-01", "2028-01-31", True),
    "M4": ("R3", "2024-04-01", "2029-03-31", False),
    "M5": ("M1", "2025-01-15", "2027-01-14", False),
}
TRUSTED = {"R1", "R2"}           # 図2 信頼する認証局の一覧
# 表2 サーバ証明書：項番 → (発行者, 開始, 終了, 失効)
SERVER = {
    "(一)": ("M1", "2026-05-01", "2027-04-30", False),
    "(二)": ("M2", "2026-08-20", "2027-08-19", False),
    "(三)": ("M3", "2026-03-01", "2027-02-28", False),
    "(四)": ("M4", "2026-10-01", "2027-09-30", False),
    "(五)": ("M5", "2026-06-15", "2027-01-14", False),
    "(六)": ("M1", "2025-12-01", "2026-11-30", False),
}

def verify(no):
    chain = [SERVER[no]]
    issuer = SERVER[no][0]
    while True:                               # 手順1：最上位までたどる
        cert = CA[issuer]; chain.append(cert)
        if cert[0] == issuer:
            top = issuer; break
        issuer = cert[0]
    if top not in TRUSTED:                    # 手順2
        return False, f"最上位 {top} が一覧にない"
    for _, s, e, _r in chain:                 # 手順3（注記1：終了日の当日は有効）
        if not (p(s) <= D <= p(e)):
            return False, f"有効期間外 {s}〜{e}"
    if any(c[3] for c in chain):              # 手順4
        return False, "失効した証明書を含む"
    return True, "成功"

result = {no: verify(no) for no in SERVER}
ok_set = [no for no, (ok, _) in result.items() if ok]
OPTIONS = {"ア": ["(一)", "(五)"], "イ": ["(一)"], "ウ": ["(一)", "(二)", "(五)"], "エ": ["(一)", "(三)", "(五)"],
           "オ": ["(一)", "(四)", "(五)"], "カ": ["(一)", "(二)", "(三)", "(四)", "(五)"]}
correct, notes = [], {}
for m, s in OPTIONS.items():
    ok = s == ok_set
    notes[m] = f"{s}：" + ("一致" if ok else f"不一致（成功するのは {ok_set}。各項番 {dict((k, v[1]) for k, v in result.items())}）")
    if ok:
        correct.append(m)
report(correct, notes)
