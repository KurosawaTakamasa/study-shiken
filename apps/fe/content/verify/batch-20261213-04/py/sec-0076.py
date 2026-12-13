# sec-0076：ログの保存期間（表1）と保護の基準（図1）に照らして，表3の各システムの適合を判定する。
from pseudo import report

# 表1：保存期間（日。1か月=30日，1年=365日）
REQUIRED = {
    ("認証ログ", None): 365,
    ("操作ログ", True): 3 * 365,
    ("操作ログ", False): 365,
    ("通信ログ", None): 6 * 30,
}
# 表2（個人情報，ログの種類）と表3（ログ収集サーバでの保存期間，転送の間隔[時間]，時刻同期）
SYSTEMS = {
    "(一)": ("勤怠システム", True, "操作ログ", 1100, 24, True),
    "(二)": ("顧客管理システム", True, "操作ログ", 730, 24, True),
    "(三)": ("社内掲示板", False, "操作ログ", 400, 24, True),
    "(四)": ("ファイアウォール", False, "通信ログ", 180, 24 * 7, True),
    "(五)": ("プロキシサーバ", False, "通信ログ", 200, 1, False),
    "(六)": ("認証サーバ", True, "認証ログ", 365, 1, True),
}


def problems(name, personal, kind, keep, interval_h, sync):
    p = []
    need = REQUIRED[(kind, personal if kind == "操作ログ" else None)]
    if keep < need:  # 判定はログ収集サーバでの保存期間で行う（システムの中の期間は問わない）
        p.append(f"保存期間 {keep}日 < {need}日")
    if interval_h > 24:  # 1日に1回以上転送
        p.append("転送が1日に1回未満")
    if not sync:
        p.append("時刻の同期をしていない")
    return p


ng, log = set(), {}
for k, s in SYSTEMS.items():
    p = problems(*s)
    log[k] = p or "適合"
    if p:
        ng.add(k)
print(log)

OPTIONS = {
    "ア": {"(二)", "(五)"},
    "イ": {"(四)", "(五)"},
    "ウ": {"(二)", "(四)", "(五)"},
    "エ": {"(一)", "(二)", "(四)", "(五)"},
    "オ": {"(二)", "(三)", "(四)", "(五)"},
    "カ": {"(二)", "(四)", "(五)", "(六)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == ng
    notes[mark] = "判定結果と一致" if ok else f"足りない {sorted(ng - s)}，余分 {sorted(s - ng)}"
    if ok:
        correct.append(mark)
report(correct, notes)
