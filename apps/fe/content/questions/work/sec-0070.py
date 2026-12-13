"""
sec-0070（シングルサインオンで，サービスごとのセッションと再認証の条件から，ログイン画面が出る操作を判断する）の
確かめ用プログラム。
図1のルール（認証基盤のセッションは4時間，サービスのセッションは最後の操作からの無操作の制限時間）と
表1（サービスごとの設定）を Python に書き直し，表2の操作を時刻の順に当てはめて，
ログイン画面が表示される操作を求め，解答群のうち正解の「ウ」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落としから出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

IDP_LIFETIME = 240  # 認証基盤のセッションの長さ（分）


def t(hhmm):
    """「10:40」のような時刻を，0時からの分に直す"""
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


# 表1：サービス（無操作の制限時間（分））
IDLE = {"勤怠": 60, "経費": 30, "人事": 15}
STEP_UP_LIMIT = 15  # 経費精算の「振込先口座の変更」：最後のログインから15分を超えていたらログイン画面
FIRST_LOGIN = t("8:50")

# 表2：操作の記録（項番，時刻，サービス，振込先口座の変更かどうか）
OPS = [
    (1, "9:00", "勤怠", False),
    (2, "10:10", "勤怠", False),
    (3, "10:20", "経費", False),
    (4, "10:40", "経費", True),
    (5, "10:50", "経費", True),
    (6, "13:00", "人事", False),
    (7, "13:20", "人事", False),
    (8, "17:10", "勤怠", False),
    (9, "17:30", "経費", False),
]


def login_screens(no_force=False, no_step_up=False, step_up_always=False, no_reset=False, expiry_needs_login=False):
    """ログイン画面が表示される操作の項番を返す。引数は読み落としを再現するためのもの"""
    idp_start = FIRST_LOGIN  # 認証基盤のセッションが始まった時刻
    last_login = FIRST_LOGIN  # 最後にログインした時刻
    last_op = {}  # サービスごとの最後の操作の時刻
    shown = []
    for no, hhmm, svc, change_account in OPS:
        now = t(hhmm)
        svc_valid = svc in last_op and now - last_op[svc] <= IDLE[svc]
        idp_valid = now - idp_start <= IDP_LIFETIME
        need = False
        if not svc_valid:
            if not idp_valid:
                need = True
            if svc == "人事" and not no_force:
                need = True  # 人事情報システムは，セッションを新しく始めるとき必ずログイン画面
            if expiry_needs_login and svc in last_op:
                need = True  # 誤り：サービスのセッションが切れたら必ずログイン画面と考える
        if svc == "経費" and change_account and not no_step_up:
            if step_up_always or now - last_login > STEP_UP_LIMIT:
                need = True
        if need:
            shown.append(no)
            last_login = now
            if not no_reset:
                idp_start = now
        last_op[svc] = now
    return shown


CHOICES = {
    "ア": [4, 8],
    "イ": [6, 7, 9],
    "ウ": [4, 6, 7, 9],
    "エ": [4, 5, 6, 7, 9],
    "オ": [4, 6, 7, 8, 9],
    "カ": [2, 4, 6, 7, 8, 9],
}
answer = login_screens()
assert [k for k, v in CHOICES.items() if v == answer] == ["ウ"]
assert login_screens(no_force=True) == CHOICES["ア"]  # 人事情報システムの「必ずログイン画面」を見落とした
assert login_screens(no_step_up=True) == CHOICES["イ"]  # 振込先口座の変更の条件を見落とした
assert login_screens(step_up_always=True) == CHOICES["エ"]  # 振込先口座の変更は毎回ログイン画面と考えた
assert login_screens(no_reset=True) == CHOICES["オ"]  # ログインし直しても，認証基盤のセッションは最初の4時間のままと考えた
assert login_screens(expiry_needs_login=True) == CHOICES["カ"]  # サービスのセッションが切れたら必ずログイン画面と考えた

# 境界の時刻に重なる操作がない（「ちょうど」の解釈で答えが変わらない）ことを確かめる
for delta in (-1, 1):
    saved = (IDP_LIFETIME, STEP_UP_LIMIT, dict(IDLE))
    IDP_LIFETIME += delta
    STEP_UP_LIMIT += delta
    for k in IDLE:
        IDLE[k] += delta
    assert login_screens() == CHOICES["ウ"]
    IDP_LIFETIME, STEP_UP_LIMIT = saved[0], saved[1]
    IDLE.update(saved[2])
