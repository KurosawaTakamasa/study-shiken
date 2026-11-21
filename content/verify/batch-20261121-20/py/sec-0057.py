# sec-0057：検査システムの振分け（図1の規則を表1に当てはめる）
import datetime as dt
from pseudo import report

INSPECT = dt.date(2026, 11, 20)            # 検査の日 11月20日（年は判定に関係しない）
THREE_DAYS_BEFORE = INSPECT - dt.timedelta(days=3)   # 11月17日

# 表1 を書き写したもの（PC, 登録, OS更新からの日数, 定義ファイルの日付）
PCS = [
    ("PC1", True, 12, dt.date(2026, 11, 19)),
    ("PC2", True, 30, dt.date(2026, 11, 18)),
    ("PC3", True, 31, dt.date(2026, 11, 20)),
    ("PC4", False, 5, dt.date(2026, 11, 20)),
    ("PC5", True, 3, dt.date(2026, 11, 16)),
    ("PC6", False, 45, dt.date(2026, 11, 10)),
]


def classify(reg, days, defdate):
    if not reg:                                        # 規則(1)
        return "拒否"
    if days > 30 or defdate < THREE_DAYS_BEFORE:       # 規則(2)「30日を超えている」「3日前の日より前」
        return "更新"
    return "業務"                                       # 規則(3)


res = {"業務": [], "更新": [], "拒否": []}
for name, reg, days, d in PCS:
    res[classify(reg, days, d)].append(name)
print(res)

S = lambda s: [] if s == "なし" else s.split("，")
OPTIONS = {
    "ア": ("PC1", "PC2，PC3，PC5", "PC4，PC6"),
    "イ": ("PC1，PC2", "PC3，PC5", "PC4，PC6"),
    "ウ": ("PC1，PC2", "PC3，PC5，PC6", "PC4"),
    "エ": ("PC1，PC2，PC3，PC5", "なし", "PC4，PC6"),
    "オ": ("PC1，PC2，PC5", "PC3", "PC4，PC6"),
}
correct, notes = [], {}
for mark, (g, u, r) in OPTIONS.items():
    ok = [S(g), S(u), S(r)] == [res["業務"], res["更新"], res["拒否"]]
    notes[mark] = f"選択肢 業務={g} 更新={u} 拒否={r}；判定 {res}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
