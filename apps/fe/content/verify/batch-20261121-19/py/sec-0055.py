# sec-0055：事案の記録（表2）から各区間の所要時間を求め、表1の目標と比べて、
# 達成できなかった「事案と区間」の集合が選択肢と完全に一致するものを選ぶ。
from datetime import datetime
from pseudo import report

def t(md):  # "11月2日 9:00" → datetime（年は計算に関係しないので 2026 とする）
    m, rest = md.split("月"); d, hm = rest.split("日 "); h, mi = hm.split(":")
    return datetime(2026, int(m), int(d), int(h), int(mi))

# 表1：重大度 → (検知, 封じ込め, 復旧) の目標（時間）。「以内」なので目標と等しければ達成
GOAL = {"高": (1, 2, 12), "中": (4, 8, 48), "低": (24, 24, 120)}
# 表2の各行
RECORDS = {
    1: ("高", "11月2日 9:00", "11月2日 10:00", "11月2日 11:30", "11月2日 20:30"),
    2: ("中", "11月5日 21:00", "11月6日 0:30", "11月6日 9:00", "11月7日 20:00"),
    3: ("高", "11月10日 14:00", "11月10日 14:50", "11月10日 16:20", "11月11日 2:30"),
    4: ("低", "11月15日 10:00", "11月16日 8:00", "11月17日 9:00", "11月19日 20:00"),
}
failed = set(); detail = []
for no, (sev, occ, det, con, rec) in RECORDS.items():
    hrs = {
        "検知": (t(det) - t(occ)).total_seconds() / 3600,      # 発生→検知
        "封じ込め": (t(con) - t(det)).total_seconds() / 3600,  # 検知→封じ込め
        "復旧": (t(rec) - t(occ)).total_seconds() / 3600,      # 注記：復旧は発生から測る
    }
    for (name, h), g in zip(hrs.items(), GOAL[sev]):
        detail.append(f"事案{no}{name} {h}h/目標{g}h")
        if h > g:
            failed.add(f"事案{no}の{name}")
print(detail)

ITEMS = [
    "事案2の封じ込め，事案4の封じ込め",
    "事案2の封じ込め，事案3の復旧",
    "事案3の復旧，事案4の封じ込め",
    "事案1の封じ込め，事案2の封じ込め，事案3の封じ込め，事案3の復旧，事案4の封じ込め",
    "事案1の検知，事案2の封じ込め，事案3の復旧，事案4の封じ込め",
    "事案2の封じ込め，事案3の復旧，事案4の封じ込め",
]
MARKS = "アイウエオカ"
correct, notes = [], {}
for mark, item in zip(MARKS, ITEMS):
    s = set(item.split("，"))
    ok = s == failed
    notes[mark] = f"{'一致' if ok else '不一致'}：選択肢 {sorted(s)}／計算で未達成 {sorted(failed)}"
    if ok:
        correct.append(mark)
report(correct, notes)
