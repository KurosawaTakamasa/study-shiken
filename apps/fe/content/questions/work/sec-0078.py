"""
sec-0078（電子メールの受信の記録・PC の検知の記録・名前解決（DNS）の記録を突き合わせて，
最初に感染した PC と時刻を特定する）の確かめ用プログラム。
表1〜表4をデータにし，「マルウェアX の通信先を検知の記録から読み取る → DNS の記録から最も早い問合せを探す →
DNS サーバの時計の進み（3分）を直す → その時刻に IP アドレスを借りていた PC を貸出しの記録から求める」
の順に調べて，解答群のうち正解の「オ」だけと一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落とし（最初にメールを受信した PC を選ぶ，別のソフトの通信先を選ぶ，
今の貸出し先を使う，時計のずれを直さない）から出る答えであることも確かめます。
（トレース表はないので，何も print しません）
"""


def t(h, m):
    """時刻を，0時からの分の数にする"""
    return h * 60 + m


def show(minutes):
    return f"{minutes // 60}時{minutes % 60:02d}分"


DNS_CLOCK_AHEAD = 3  # DNS サーバの時計は，正しい時刻より3分進んでいる
END = t(23, 59)

# 表1の「宛先の利用者（使っているPC）」の欄：利用者と PC
PC_OF = {"B氏": "PC-03", "C氏": "PC-08", "D氏": "PC-11", "E氏": "PC-14"}

# 表1：メールの受信の記録（時刻，宛先，添付ファイル）
MAIL_LOG = [
    (t(8, 50), "C氏", "カタログ.pdf"),
    (t(9, 12), "B氏", "請求書_1118.xlsm"),
    (t(9, 18), "D氏", "請求書_1118.xlsm"),
    (t(9, 18), "E氏", "請求書_1118.xlsm"),
]
X_FILE = "請求書_1118.xlsm"

# 表2：検知の記録（PC，検知の時刻，検知した名前，状態，通信先）
DETECTIONS = [
    ("PC-03", t(13, 2), "マルウェアX", "保存のみ", None),
    ("PC-08", t(13, 4), "広告表示ソフトY", "実行済み", "dl.y-ads.example"),
    ("PC-11", t(13, 7), "マルウェアX", "実行済み", "sync.x-ctl.example"),
    ("PC-14", t(13, 9), "マルウェアX", "実行済み", "sync.x-ctl.example"),
]

# 表3：IP アドレスの貸出しの記録（IP アドレス，PC，始まり，終わり）
LEASES = [
    ("192.168.1.12", "PC-03", t(8, 30), END),
    ("192.168.1.18", "PC-08", t(8, 45), END),
    ("192.168.1.23", "PC-14", t(8, 40), t(9, 30)),
    ("192.168.1.23", "PC-11", t(9, 31), END),
    ("192.168.1.45", "PC-14", t(9, 31), END),
]

# 表4：DNS サーバの記録（DNS サーバの時計の時刻，問合せ元の IP アドレス，問い合わせた名前）
DNS_LOG = [
    (t(9, 5), "192.168.1.18", "dl.y-ads.example"),
    (t(9, 15), "192.168.1.12", "www.kn-trade.example"),
    (t(9, 32), "192.168.1.23", "sync.x-ctl.example"),
    (t(9, 35), "192.168.1.18", "dl.y-ads.example"),
    (t(10, 2), "192.168.1.45", "sync.x-ctl.example"),
    (t(10, 9), "192.168.1.23", "sync.x-ctl.example"),
    (t(10, 32), "192.168.1.45", "sync.x-ctl.example"),
]


def pc_at(ip, minutes, use_current=False):
    """その時刻に IP アドレスを借りていた PC を返す。use_current は，今（調査の時点）の貸出し先を使う読み落とし"""
    found = [pc for a, pc, start, end in LEASES if a == ip and (use_current and end == END or not use_current and start <= minutes <= end)]
    assert len(found) == 1, (ip, minutes, found)
    return found[0]


def first_infection(wrong_software=False, no_clock_fix=False, use_current=False):
    """最初に感染した PC と時刻を返す。引数は，読み落としを一つずつ再現するためのもの"""
    name = "広告表示ソフトY" if wrong_software else "マルウェアX"
    domains = {d[4] for d in DETECTIONS if d[2] == name and d[3] == "実行済み"}
    assert len(domains) == 1
    domain = domains.pop()
    clock, ip, _ = min(row for row in DNS_LOG if row[2] == domain)
    real = clock if no_clock_fix else clock - DNS_CLOCK_AHEAD
    return pc_at(ip, real, use_current), show(real)


def first_mail():
    """マルウェアX の添付ファイルが付いたメールを，最初に受信した利用者の PC と時刻（読み落としの再現）"""
    when, user, _ = min(row for row in MAIL_LOG if row[2] == X_FILE)
    return PC_OF[user], show(when)


CHOICES = {
    "ア": ("PC-03", "9時12分"),
    "イ": ("PC-08", "9時02分"),
    "ウ": ("PC-11", "9時29分"),
    "エ": ("PC-11", "9時32分"),
    "オ": ("PC-14", "9時29分"),
}
answer = first_infection()
assert [k for k, v in CHOICES.items() if v == answer] == ["オ"]
assert first_mail() == CHOICES["ア"]  # 最初にメールを受信した PC を選んだ（保存のみで，実行していない）
assert first_infection(wrong_software=True) == CHOICES["イ"]  # 別のソフト（広告表示ソフトY）の通信先を選んだ
assert first_infection(use_current=True) == CHOICES["ウ"]  # 時刻は直したが，今の貸出し先の PC を選んだ
assert first_infection(no_clock_fix=True) == CHOICES["エ"]  # DNS サーバの時計のずれを直さなかった

# 問題文のつじつまの確かめ
infected = {d[0] for d in DETECTIONS if d[2] == "マルウェアX" and d[3] == "実行済み"}
first_query = {}
for clock, ip, name in sorted(DNS_LOG):
    if name == "sync.x-ctl.example":
        real = clock - DNS_CLOCK_AHEAD
        pc = pc_at(ip, real)
        # 感染した PC は，最初の問合せから 30 分ごとに問い合わせる
        if pc in first_query:
            assert (real - first_query[pc]) % 30 == 0
        else:
            first_query[pc] = real
assert set(first_query) == infected  # 通信先に問い合わせた PC と，「実行済み」の PC が一致する
for pc, real in first_query.items():
    user = [u for u, p in PC_OF.items() if p == pc][0]
    received = min(w for w, u, f in MAIL_LOG if u == user and f == X_FILE)
    assert received < real  # 感染は，メールを受信した後
