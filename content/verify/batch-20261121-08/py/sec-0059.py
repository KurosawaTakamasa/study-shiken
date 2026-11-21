# sec-0059：セッション固定攻撃
from pseudo import report

# 問題文の設計をデータに書き写す（表1・図1）
def simulate(regenerate_on_login=False):
    sessions = {}           # セッションID → 会員（サーバだけに記録：図1）
    cookies = {"M": None, "U": None}
    import itertools
    cnt = itertools.count(1)
    def screen1(who, sid_in_url=None):
        if sid_in_url is not None:             # 表1 画面1：URL の sid= を受け入れ Cookie に保存
            cookies[who] = sid_in_url; sessions.setdefault(sid_in_url, None)
        elif cookies[who] is None:
            sid = f"S{next(cnt)}"; cookies[who] = sid; sessions[sid] = None
    def screen2(who, member):
        sid = cookies[who]
        if regenerate_on_login:                # 対策：新しい ID を発行し直し、古い ID を無効
            del sessions[sid]; sid = f"S{next(cnt)}"; cookies[who] = sid
        sessions[sid] = member                 # 表1 画面2：今の ID に会員を結び付け、ID は変えない
    def screen3(who):
        return sessions.get(cookies[who])      # 表1 画面3
    # 図2 の手順
    screen1("M"); X = cookies["M"]             # (1)
    screen1("U", sid_in_url=X)                 # (2)(3) リンクをクリック
    screen2("U", "U")                          # (3) ログイン
    return screen3("M")                        # (4)

before = simulate(False)
after = simulate(True)
facts = {
    "https": True,            # 図1：全画面 HTTPS ずみ。攻撃者は X を自分で発行しており盗み見は不要
    "id_bits": 128,           # 図1：推測されにくい。X は M 自身が発行させた値で推測は不要
    "logout_invalidates": True,  # 図1：ログアウトで無効にする設計ずみ。図2 に U のログアウトはない
    "cookie_has_member_id": False,  # 図1：Cookie にはセッションIDだけ
}
OPTIONS = {
    "ア": (not facts["https"]) and False,  # 既に HTTPS。X は M が自分で得ており、盗聴は原因でない
    "イ": facts["id_bits"] < 128,           # 128 ビットで推測困難。そもそも推測不要
    "ウ": before == "U" and after is None, # 実際に (4) で U として表示でき、再発行で防げる
    "エ": not facts["logout_invalidates"],
    "オ": facts["cookie_has_member_id"],
}
notes = {
    "ア": "図1で全画面HTTPS。X は M 自身が(1)で発行させた値で盗み見る必要がない",
    "イ": "図1でセッションIDは推測されにくい128ビット乱数。M は X を自分で入手している",
    "ウ": f"シミュレーション：対策なしで(4)の表示 {before}、ログイン時に再発行すると {after}",
    "エ": "図1でログアウト時に無効にする設計。図2にUのログアウトは出てこない",
    "オ": "図1でCookieにはセッションIDだけを保存。会員IDは保存されない",
}
report([k for k, v in OPTIONS.items() if v], notes)
