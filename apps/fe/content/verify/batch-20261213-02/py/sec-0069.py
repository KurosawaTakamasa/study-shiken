# sec-0069：表1〜3と図1のルールを書き写し，基準日 2026-12-01 の見直しで対応するリスクと優先順位を求める。
from datetime import date
from pseudo import report

# 表1：資産 → (機密性, 完全性, 可用性, 個人情報を含むか)
ASSETS = {
    "公開Webサーバ": (1, 2, 2, False),
    "顧客管理サーバ": (3, 3, 2, True),
    "設計図面ファイルサーバ": (3, 2, 2, False),
    "営業用ノートPC": (2, 1, 1, True),
    "勤怠管理システム": (2, 2, 1, True),
}
# 表2：項番 → (資産, 脅威, 脆弱性)
RISKS = {
    1: ("公開Webサーバ", 3, 2), 2: ("顧客管理サーバ", 2, 2), 3: ("顧客管理サーバ", 1, 2),
    4: ("設計図面ファイルサーバ", 3, 2), 5: ("設計図面ファイルサーバ", 2, 1),
    6: ("営業用ノートPC", 3, 2), 7: ("勤怠管理システム", 1, 2),
}
# 表3：対象リスク → 完了日（未完了は None）
DONE = {2: date(2026, 9, 10), 6: date(2026, 10, 31), 4: date(2026, 11, 20), 1: None, 7: None}
BASE = date(2026, 12, 1)

rows = []
for no, (asset, threat, vul) in RISKS.items():
    c, i, a, personal = ASSETS[asset]
    value = max(c, i, a)                                   # 図1：最も大きい評価値
    d = DONE.get(no)
    if d is not None and date(2026, 10, 2) <= d <= BASE:   # 図1：10/2〜基準日に完了した対策だけ 1 下げる
        vul = max(1, vul - 1)
    risk = value * threat * vul
    respond = risk >= 9 or (personal and risk >= 6)        # 図1：9以上，個人情報は6以上
    rows.append((no, value, vul, risk, respond))
order = [no for no, v, vu, r, ok in sorted([x for x in rows if x[4]], key=lambda x: (-x[3], -x[1], -x[2], x[0]))]
print(rows, order)

OPTIONS = {"ア": [2, 1, 4, 3, 6], "イ": [2, 1, 4], "ウ": [2, 4, 3, 6], "エ": [1, 4, 3, 2, 6], "オ": [1, 2, 4, 3, 6]}
correct, notes = [], {}
for m, opt in OPTIONS.items():
    ok = opt == order
    notes[m] = f"記載 {opt} / 計算 {order}" + ("" if ok else "：一致しない")
    if ok: correct.append(m)
notes["根拠"] = "リスク値 (1)12 (2)12 (3)6個人 (4)9（11/20完了で脆弱性1） (5)6受容 (6)6個人（10/31完了で脆弱性1） (7)4受容。(2)は9/10完了で表2に反映済み"
report(correct, notes)
