"""
sec-0009：フルバックアップ＋増分バックアップからの復旧

■ 問題の要約
  日曜22時にフル，月〜土の22時に増分（直前のバックアップ以降の変更だけ）を取得する。
  リストアはフル4時間，増分1回0.5時間。木曜10時にディスクが故障した。
  復旧できる時点と，リストアに掛かる時間の組合せを選ぶ。

■ 確かめ方
  1週間のバックアップの予定を時刻つきのデータにし，故障時刻より前に完了したものを集める。
  増分は「直前のバックアップ以降の差分」なので，最後のフル＋その後の増分を全部，順に当てる必要がある。
  これを関数で計算し，解答群の各行と比べる。
  （時刻は「日曜0時からの時間」で表す。日曜=0，月=1，… の曜日番号×24＋時）
"""
from pseudo import report

DAYS = ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"]


def t(day, hour):
    """曜日と時刻を，日曜0時からの経過時間に直す。"""
    return DAYS.index(day) * 24 + hour


# 図1：バックアップの予定（22時台のうちに完了。取得したデータは22時時点のものとみなす）
BACKUPS = [("full", t("日曜日", 22))] + [("inc", t(d, 22)) for d in DAYS[1:]]
RESTORE_HOURS = {"full": 4.0, "inc": 0.5}
FAIL = t("木曜日", 10)   # 木曜日の10時に故障


def plan(fail_time):
    """故障時刻までに完了したバックアップから，復旧できる時点とリストア時間を求める。"""
    done = [b for b in BACKUPS if b[1] + 1 <= fail_time]   # 22時台のうちに完了＝遅くとも23時
    last_full = max(i for i, b in enumerate(done) if b[0] == "full")
    chain = done[last_full:]          # フル＋その後の増分を全部当てる
    point = chain[-1][1]
    hours = sum(RESTORE_HOURS[k] for k, _ in chain)
    return f"{DAYS[point // 24]}の{point % 24}時", hours, chain


point, hours, chain = plan(FAIL)
print("当てるバックアップ：", [(k, f"{DAYS[x // 24]}{x % 24}時") for k, x in chain])
print("復旧できる時点：", point, "リストア時間：", hours)

OPTIONS = {
    "ア": ("木曜日の10時", 4.5),
    "イ": ("木曜日の10時", 5.5),
    "ウ": ("水曜日の22時", 4.5),
    "エ": ("水曜日の22時", 5.5),
    "オ": ("火曜日の22時", 5.0),
}

correct, notes = [], {}
for mark, (p, h) in OPTIONS.items():
    why = []
    if p != point:
        why.append(f"時点が違う（{p}。正しくは{point}。故障時刻のデータは保存されていない／水曜分の増分も使える）")
    if h != hours:
        why.append(f"時間が違う（{h}。フル4＋増分0.5×3＝{hours}）")
    if not why:
        correct.append(mark)
        notes[mark] = f"{point}・{hours}時間 と一致（フル＋月火水の増分3回）"
    else:
        notes[mark] = "，".join(why)
    print(mark, notes[mark])

report(correct, notes)
