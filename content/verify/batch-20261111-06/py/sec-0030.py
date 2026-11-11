# sec-0030：サーバ証明書の定期点検
# 図1の規則1〜4を関数にし、表1の各証明書を2026-12-01で判定する。
from datetime import date, timedelta
from pseudo import report

CHECK = date(2026, 12, 1)
ROWS = {
    "一": ("www.example.jp", "認証局P", "www.example.jp", date(2026, 3, 1), date(2027, 3, 31), 2048),
    "二": ("shop.example.jp", "認証局P", "*.example.jp", date(2026, 1, 6), date(2027, 1, 5), 2048),
    "三": ("api.dev.example.jp", "認証局P", "*.example.jp", date(2026, 6, 10), date(2027, 6, 9), 2048),
    "四": ("mail.example.jp", "認証局P", "mail.example.jp", date(2025, 12, 26), date(2026, 12, 25), 4096),
    "五": ("news.example.jp", "認証局P", "news.example.jp", date(2026, 9, 1), date(2027, 8, 31), 1024),
}

def name_match(pattern, fqdn):
    # 規則2：先頭ラベルが * のときは、ドットを含まない一つのラベルに一致
    p, f = pattern.split("."), fqdn.split(".")
    if p[0] == "*":
        return len(p) == len(f) and p[1:] == f[1:] and f[0] != ""
    return pattern == fqdn

def violations(fqdn, issuer, name, start, end, bits, days=31):
    v = []
    if issuer != "認証局P": v.append("規則1")
    if not name_match(name, fqdn): v.append("規則2")
    if not (start <= CHECK <= end and end >= CHECK + timedelta(days=days)): v.append("規則3")
    if bits < 2048: v.append("規則4")
    return v

# 「31日後以降」の読み方（30日・31日・32日）を変えても結果が変わらないかも確かめる
results = {}
for d in (30, 31, 32):
    results[d] = {k for k, r in ROWS.items() if violations(*r, days=d)}
    print(f"days={d}:", {k: violations(*r, days=d) for k, r in ROWS.items()})
ng = results[31]
print("読み方による違い:", results)

OPTIONS = {
    "ア": {"三", "四"}, "イ": {"二", "三", "四", "五"}, "ウ": {"四", "五"},
    "エ": {"二", "四", "五"}, "オ": {"三", "四", "五"}, "カ": {"三", "五"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    notes[m] = f"{sorted(s)}：不適合 {sorted(ng)} と{'一致' if s == ng else '不一致'}"
    if s == ng: correct.append(m)
report(correct, notes)
