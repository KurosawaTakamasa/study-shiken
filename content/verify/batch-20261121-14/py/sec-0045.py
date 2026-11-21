# sec-0045：証明書の連鎖の検証。表1・表2・図2を書き写し、図1の手順1〜5を関数にして各サーバ証明書を判定する。
from datetime import date
from pseudo import report

D = lambda s: date.fromisoformat(s)
TODAY = date(2026, 12, 10)                 # 問題文「2026年12月10日に接続した」
TRUSTED = {"R1", "R2"}                     # 図2
# 表1：名前 → (発行者, 開始, 終了, 失効)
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
# 表2
SERVER = {
    "(一)": ("M1", "2026-05-01", "2027-04-30", False),
    "(二)": ("M2", "2026-08-20", "2027-08-19", False),
    "(三)": ("M3", "2026-03-01", "2027-02-28", False),
    "(四)": ("M4", "2026-10-01", "2027-09-30", False),
    "(五)": ("M5", "2026-06-15", "2027-01-14", False),
    "(六)": ("M1", "2025-12-01", "2026-11-30", False),
}

def verify(cert):
    chain = [cert]; issuer = cert[0]
    while True:                            # 手順1：発行者をたどり、自己発行で止める
        c = CA[issuer]; chain.append(c)
        if c[0] == issuer: break
        issuer = c[0]
    root = issuer
    if root not in TRUSTED: return False, f"最上位 {root} が信頼する一覧にない（手順2）"
    for c in chain:                        # 手順3（注記1：終了日の当日までは有効）
        if not (D(c[1]) <= TODAY <= D(c[2])): return False, f"有効期間外 {c[1]}〜{c[2]}（手順3）"
    for c in chain:                        # 手順4
        if c[3]: return False, "失効した証明書を含む（手順4）"
    return True, "成功（手順5）"

res = {k: verify(v) for k, v in SERVER.items()}
ok_set = [k for k, (ok, _) in res.items() if ok]
OPTIONS = {"ア": ["(一)"], "イ": ["(一)", "(五)"], "ウ": ["(一)", "(二)", "(五)"], "エ": ["(一)", "(三)", "(五)"],
           "オ": ["(一)", "(四)", "(五)"], "カ": ["(一)", "(二)", "(三)", "(四)", "(五)"]}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == ok_set
    notes[mark] = f"選択肢 {s}／判定で成功 {ok_set}（{'; '.join(k + ':' + r for k, (_, r) in res.items())}） → {'一致' if ok else '不一致'}"
    if ok: correct.append(mark)
report(correct, notes)
