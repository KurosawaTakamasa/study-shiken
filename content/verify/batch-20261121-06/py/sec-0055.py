# sec-0055：表2の記録から各区間の所要時間を求め，表1の目標（以内＝≦）と比べる。
from datetime import datetime
from pseudo import report

# 表1：重大度 → (検知の目標, 封じ込めの目標, 復旧の目標) [時間]。注記：検知・封じ込めは前の時点から，復旧は発生から測る
GOAL = {"高": (1, 2, 12), "中": (4, 8, 48), "低": (24, 24, 120)}
Y = 2026  # 年は表にないが，同じ年の11月の中で完結するので結果に影響しない
def t(m, d, hh, mm): return datetime(Y, m, d, hh, mm)
# 表2の行をそのまま書き写す
CASES = {
    1: ("高", t(11, 2, 9, 0), t(11, 2, 10, 0), t(11, 2, 11, 30), t(11, 2, 20, 30)),
    2: ("中", t(11, 5, 21, 0), t(11, 6, 0, 30), t(11, 6, 9, 0), t(11, 7, 20, 0)),
    3: ("高", t(11, 10, 14, 0), t(11, 10, 14, 50), t(11, 10, 16, 20), t(11, 11, 2, 30)),
    4: ("低", t(11, 15, 10, 0), t(11, 16, 8, 0), t(11, 17, 9, 0), t(11, 19, 20, 0)),
}
def hours(a, b): return (b - a).total_seconds() / 3600

failed = set(); detail = []
for no, (sev, occ, det, cont, rec) in CASES.items():
    g = GOAL[sev]
    spans = {"検知": hours(occ, det), "封じ込め": hours(det, cont), "復旧": hours(occ, rec)}
    for (name, h), limit in zip(spans.items(), g):
        detail.append(f"事案{no}{name} {h}h/目標{limit}h")
        if h > limit:
            failed.add((no, name))

def parse(text):
    out = set()
    for part in text.split("，"):
        no = int(part[2]); name = part[4:]
        out.add((no, name))
    return out

OPTIONS = {
    "ア": "事案2の封じ込め，事案4の封じ込め",
    "イ": "事案2の封じ込め，事案3の復旧",
    "ウ": "事案2の封じ込め，事案3の復旧，事案4の封じ込め",
    "エ": "事案3の復旧，事案4の封じ込め",
    "オ": "事案1の封じ込め，事案2の封じ込め，事案3の封じ込め，事案3の復旧，事案4の封じ込め",
    "カ": "事案1の検知，事案2の封じ込め，事案3の復旧，事案4の封じ込め",
}
print(detail)
correct, notes = [], {}
for mark, text in OPTIONS.items():
    s = parse(text)
    ok = s == failed
    notes[mark] = f"選択肢 {sorted(s)}，計算で未達成 {sorted(failed)}，不足 {sorted(failed - s)}，余分 {sorted(s - failed)}"
    if ok:
        correct.append(mark)
report(correct, notes)
