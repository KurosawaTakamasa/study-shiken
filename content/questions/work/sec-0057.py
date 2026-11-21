"""
sec-0057（接続する前にPCを検査して，つなぐネットワークを決めるしくみ）の確かめ。
図1（振分けの規則）と表1（検査したPCの状況）をデータにして，各PCの振分け先を求め，
解答群のうち正解の組合せだけが一致すること，誤りの選択肢がそれぞれの取り違え
（日数の境界，登録していないPCを更新専用にする，一つの条件だけで判断する）から出てくることを assert で確かめます。
（トレース表はないので，何も print しません。）
"""
import datetime

TODAY = datetime.date(2026, 11, 20)  # 検査の日（11月20日）

# 表1：PC → (A社が登録したPCか, OSの更新プログラムを適用してからの日数, 定義ファイルの日付)
PCS = {
    "PC1": (True, 12, datetime.date(2026, 11, 19)),
    "PC2": (True, 30, datetime.date(2026, 11, 18)),
    "PC3": (True, 31, datetime.date(2026, 11, 20)),
    "PC4": (False, 5, datetime.date(2026, 11, 20)),
    "PC5": (True, 3, datetime.date(2026, 11, 16)),
    "PC6": (False, 45, datetime.date(2026, 11, 10)),
}


def classify(reg, days, defdate, mode="ok"):
    """
    図1の規則を(1)から順に調べ，"業務" / "更新" / "拒否" を返す。
    mode="ok"       … 規則どおり
    mode="ge30"     … 日数の境界を取り違え，30日ちょうども(2)に当てはまると考えたとき
    mode="reg_last" … 登録していないPCでも，古ければ更新専用ネットワークに入れると考えたとき
    mode="reg_only" … 登録の有無だけで判断するとき
    mode="os_only"  … (2)をOSの日数だけで判断するとき
    """
    old_os = days >= 30 if mode == "ge30" else days > 30
    old_def = defdate < TODAY - datetime.timedelta(days=3)
    if mode == "os_only":
        old_def = False
    if mode == "reg_only":
        old_os = old_def = False
    if mode == "reg_last" and (old_os or old_def):
        return "更新"
    if not reg:
        return "拒否"
    if old_os or old_def:
        return "更新"
    return "業務"


def result(mode="ok"):
    groups = {"業務": [], "更新": [], "拒否": []}
    for name, (reg, days, defdate) in PCS.items():
        groups[classify(reg, days, defdate, mode)].append(name)
    return tuple("，".join(groups[g]) or "なし" for g in ("業務", "更新", "拒否"))


CHOICES = {
    "ア": ("PC1", "PC2，PC3，PC5", "PC4，PC6"),
    "イ": ("PC1，PC2", "PC3，PC5", "PC4，PC6"),
    "ウ": ("PC1，PC2", "PC3，PC5，PC6", "PC4"),
    "エ": ("PC1，PC2，PC3，PC5", "なし", "PC4，PC6"),
    "オ": ("PC1，PC2，PC5", "PC3", "PC4，PC6"),
}

CORRECT = result()
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["イ"]
assert result("ge30") == CHOICES["ア"]
assert result("reg_last") == CHOICES["ウ"]
assert result("reg_only") == CHOICES["エ"]
assert result("os_only") == CHOICES["オ"]
assert len(set(CHOICES.values())) == len(CHOICES)
