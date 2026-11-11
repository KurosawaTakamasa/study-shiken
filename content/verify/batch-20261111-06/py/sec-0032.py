# sec-0032：電子署名付き請求書の受付とタイムスタンプ
# 図1の条件1〜3と署名時刻の決め方を関数にし、表1・表2で判定する。
from datetime import datetime as dt
from pseudo import report

CERT = {
    "C1": (dt(2026, 4, 1), dt(2027, 3, 31, 23, 59, 59), None),
    "C2": (dt(2025, 10, 1), dt(2026, 9, 30, 23, 59, 59), None),
    "C3": (dt(2026, 1, 1), dt(2026, 12, 31, 23, 59, 59), dt(2026, 10, 15, 9, 0)),
}
INV = {
    "一": ("C1", True, None, dt(2026, 11, 5, 10, 20)),
    "二": ("C2", True, dt(2026, 9, 28, 16, 40), dt(2026, 10, 3, 9, 15)),
    "三": ("C2", True, None, dt(2026, 10, 2, 14, 5)),
    "四": ("C3", True, dt(2026, 10, 14, 17, 30), dt(2026, 10, 20, 11, 0)),
    "五": ("C3", True, None, dt(2026, 10, 16, 8, 50)),
    "六": ("C1", False, dt(2026, 11, 2, 13, 0), dt(2026, 11, 4, 15, 30)),
}
def accept(c, sig_ok, ts, recv):
    t = ts if ts else recv                     # 署名時刻：タイムスタンプがあればその時刻、なければ受け取った時刻
    s, e, rev = CERT[c]
    if not sig_ok: return False, "条件1違反"
    if not (s <= t <= e): return False, f"条件2違反（署名時刻 {t}）"
    if rev and not (t < rev): return False, f"条件3違反（署名時刻 {t} ≧ 無効日時 {rev}）"
    return True, f"受付（署名時刻 {t}）"
res = {k: accept(*v) for k, v in INV.items()}
for k, v in res.items(): print(k, v)
ok = {k for k, (a, _) in res.items() if a}

OPTIONS = {
    "ア": {"一", "四"}, "イ": {"一", "二"}, "ウ": {"一", "二", "三", "四"},
    "エ": {"一", "二", "四"}, "オ": {"一", "四", "五"}, "カ": {"一", "二", "四", "六"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    notes[m] = f"{sorted(s)}：受け付ける {sorted(ok)} と{'一致' if s == ok else '不一致'}"
    if s == ok: correct.append(m)
report(correct, notes)
