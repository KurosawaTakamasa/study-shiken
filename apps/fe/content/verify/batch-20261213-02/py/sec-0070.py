# sec-0070：表1・図1・表2を書き写し，各操作でログイン画面が出るかを時刻を追って判定する。
from pseudo import report

def t(s):
    h, m = map(int, s.split(":")); return h * 60 + m

LIMIT = {"勤怠": 60, "経費": 30, "人事": 15}           # 表1：無操作の制限時間
OPS = [(1, "9:00", "勤怠", "open"), (2, "10:10", "勤怠", ""), (3, "10:20", "経費", "open"),
       (4, "10:40", "経費", "口座"), (5, "10:50", "経費", "口座"), (6, "13:00", "人事", "open"),
       (7, "13:20", "人事", ""), (8, "17:10", "勤怠", ""), (9, "17:30", "経費", "")]

auth_login = t("8:50")          # 認証基盤に最後にログインした時刻
last_op = {}                    # サービスごとの最後の操作の時刻（セッションの有無）
shown = []
for no, ts, svc, kind in OPS:
    now = t(ts)
    auth_ok = now - auth_login < 240            # 図1：ログインから4時間が過ぎると切れる
    sess_ok = svc in last_op and now - last_op[svc] <= LIMIT[svc]   # 「過ぎると」切れる（ちょうどは有効）
    login = False
    if not sess_ok:
        if not auth_ok: login = True            # 認証基盤も切れている
        if svc == "人事": login = True          # 表1：人事は新しく始めるとき必ずログイン画面
    if svc == "経費" and kind == "口座" and now - auth_login > 15:
        login = True                            # 表1：最後のログインから15分を超えていれば
    if login:
        shown.append(no); auth_login = now      # その場でログインし直す
    last_op[svc] = now
print(shown)

OPTIONS = {"ア": [4, 8], "イ": [6, 7, 9], "ウ": [4, 6, 7, 9], "エ": [4, 5, 6, 7, 9], "オ": [4, 6, 7, 8, 9], "カ": [2, 4, 6, 7, 8, 9]}
correct, notes = [], {}
for m, opt in OPTIONS.items():
    ok = opt == shown
    notes[m] = f"記載 {opt} / 計算 {shown}" + ("" if ok else "：一致しない")
    if ok: correct.append(m)
notes["根拠"] = "(2)は勤怠が切れているが認証基盤有効で画面なし。(4)8:50から15分超。(5)10:40再ログインから10分。(6)(7)人事は新規開始で必ず。(8)認証基盤は13:20+4h=17:20まで有効。(9)17:20で切れている"
report(correct, notes)
