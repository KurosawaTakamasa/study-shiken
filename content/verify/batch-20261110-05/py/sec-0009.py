"""sec-0009：バックアップからの復旧。復旧できる時点とリストア時間を求める。"""
from pseudo import report

MARKS = "アイウエオ"
DAYS = ["日", "月", "火", "水", "木", "金", "土"]   # 週は日曜日から始まり土曜日で終わる
# 図1：日曜22時フル，月〜土の22時に増分（直前のバックアップ以降の差分）。22時台に完了。
backups = [(d, 22, "フル" if d == "日" else "増分") for d in DAYS]
FULL_H, INC_H = 4.0, 0.5   # 図1：フルのリストア4時間，増分1回分0.5時間
failure = ("木", 10)       # 木曜日の10時に全データ消失

def t(day, hour):
    return DAYS.index(day) * 24 + hour

def plan():
    # 故障より前に完了したバックアップ（22時台に完了 → 22時開始なら23時までに完了とみなす）
    done = [b for b in backups if t(b[0], b[1]) + 1 <= t(*failure)]
    # 最後のフルから順に：フル＋その後の増分を全て当てる（増分は直前のバックアップ以降の差分なので全部必要）
    last_full = max(i for i, b in enumerate(done) if b[2] == "フル")
    chain = done[last_full:]
    hours = FULL_H + INC_H * (len(chain) - 1)
    point = f"{chain[-1][0]}曜日の{chain[-1][1]}時"
    return point, hours

point, hours = plan()
OPTIONS = [("木曜日の10時", 4.5), ("木曜日の10時", 5.5), ("水曜日の22時", 4.5), ("水曜日の22時", 5.5), ("火曜日の22時", 5.0)]
correct, notes = [], {}
for mark, (p, h) in zip(MARKS, OPTIONS):
    ok = (p, h) == (point, hours)
    notes[mark] = f"選択肢 ({p}, {h}時間) / 計算 ({point}, {hours}時間：フル1回＋増分{int((hours-FULL_H)/INC_H)}回) → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
