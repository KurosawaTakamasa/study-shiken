# sec-0057：検査システムの振分け。図1の規則と表1を書き写して判定する。
import datetime
from pseudo import report

TODAY = datetime.date(2026, 11, 20)        # 「ある日（11月20日）」。年は判定に影響しない
# 表1：(登録しているか, OS更新からの日数, 定義ファイルの日付)
PCS = {
    "PC1": (True, 12, (11, 19)),
    "PC2": (True, 30, (11, 18)),
    "PC3": (True, 31, (11, 20)),
    "PC4": (False, 5, (11, 20)),
    "PC5": (True, 3, (11, 16)),
    "PC6": (False, 45, (11, 10)),
}


def classify(reg, days, defdate):
    # 図1：規則は(1)から順に調べ，最初に当てはまった規則で振り分ける
    if not reg:                                                   # (1)
        return "拒否"
    three_days_before = TODAY - datetime.timedelta(days=3)        # 11月17日
    d = datetime.date(2026, *defdate)
    if days > 30 or d < three_days_before:                        # (2)「30日を超えている」「3日前の日より前」
        return "更新"
    return "業務"                                                  # (3)


res = {pc: classify(*v) for pc, v in PCS.items()}
groups = {k: sorted(pc for pc, g in res.items() if g == k) for k in ("業務", "更新", "拒否")}


def parse(s):
    return [] if s == "なし" else sorted(s.split("，"))


OPTIONS = {
    "ア": ("PC1，PC2", "PC3，PC5", "PC4，PC6"),
    "イ": ("PC1", "PC2，PC3，PC5", "PC4，PC6"),
    "ウ": ("PC1，PC2", "PC3，PC5，PC6", "PC4"),
    "エ": ("PC1，PC2，PC3，PC5", "なし", "PC4，PC6"),
    "オ": ("PC1，PC2，PC5", "PC3", "PC4，PC6"),
}
correct, notes = [], {}
for mark, (g, u, r) in OPTIONS.items():
    ok = parse(g) == groups["業務"] and parse(u) == groups["更新"] and parse(r) == groups["拒否"]
    notes[mark] = f"選択肢 業務={g}／更新={u}／拒否={r}；判定結果 {groups}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
notes["判定の内訳"] = res
report(correct, notes)
