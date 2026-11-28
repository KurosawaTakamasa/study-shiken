"""
sec-0060（入退室・VPN・ファイルの操作の記録を突き合わせて，本人ではあり得ない操作を見つける）の確認用プログラム。
表1〜表3の記録と図の判定の規則を，そのまま Python に書き直して，表3の操作ごとに
「本人ではあり得ない」かを判定し，解答群のうち正解が「ウ」だけであることを assert で確かめます。
誤りの選択肢が，よくある間違い（一つの記録だけを見る，時刻の前後を読み違える，正当な在宅勤務の接続を不正とする）
から来ることもあわせて確かめます。トレース表はないので，何も print しません。
"""


def minutes(hhmm):
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


# 表1：B氏の入退室の記録（入室と退室の組）
IN_OFFICE = [("08:52", "12:05"), ("12:58", "18:10")]
# 表2：B氏の利用者IDによるVPNの接続の記録（接続番号：開始，終了）
VPN = {"V1": ("07:40", "08:30"), "V2": ("10:15", "10:45"), "V3": ("20:30", "21:15")}
# 表3：B氏の利用者IDによるファイルサーバの操作の記録（項番：時刻，接続元）
OPS = {
    "(一)": ("08:12", "V1"),
    "(二)": ("10:31", "V2"),
    "(三)": ("12:40", "社内PC"),
    "(四)": ("13:05", "社内PC"),
    "(五)": ("18:06", "社内PC"),
    "(六)": ("20:47", "V3"),
}


def inside(t, ranges=IN_OFFICE):
    """時刻 t に，B氏が社内にいるか（入室の時刻から退室の時刻まで）"""
    return any(minutes(a) <= minutes(t) <= minutes(b) for a, b in ranges)


def impossible(item, ranges=IN_OFFICE, rule1=True, rule2=True):
    t, src = OPS[item]
    if src == "社内PC":
        # 規則2：社内PCは社内からしか操作できない。社内にいない時刻の操作は本人ではあり得ない
        return rule2 and not inside(t, ranges)
    start, end = VPN[src]
    # VPN の接続が記録の時刻を含むことの確認（記録の作り方の誤りを防ぐ）
    assert minutes(start) <= minutes(t) <= minutes(end)
    # 規則1：VPN は社外からしか接続できない。接続している間に一度でも社内にいれば，その接続は本人ではあり得ない
    if not rule1:
        return False
    return any(
        not (minutes(b) < minutes(start) or minutes(end) < minutes(a)) for a, b in ranges
    )


def answer(**kw):
    return "，".join(k for k in OPS if impossible(k, **kw))


CORRECT = answer()
assert CORRECT == "(二)，(三)"

CHOICES = {
    "ア": "(二)",
    "イ": "(三)",
    "ウ": "(二)，(三)",
    "エ": "(二)，(三)，(五)",
    "オ": "(一)，(二)，(三)，(六)",
    "カ": "(二)，(三)，(四)，(五)",
}
# 誤りの選択肢の由来
assert answer(rule2=False) == CHOICES["ア"]  # VPN と入退室だけを突き合わせた
assert answer(rule1=False) == CHOICES["イ"]  # 社内PCと入退室だけを突き合わせた
# 退室の時刻 18:10 を 18:00 と読み違えると (五) も入る
assert answer(ranges=[("08:52", "12:05"), ("12:58", "18:00")]) == CHOICES["エ"]
# 12:58 の2回目の入室を見落とし，12:05 の退室の後はずっと社外にいたと考えると (四) と (五) も入る
assert answer(ranges=[("08:52", "12:05")]) == CHOICES["カ"]
# 社外からの VPN の接続も全て不正とみなすと，(一) と (六) も入る
assert "，".join(k for k in OPS if impossible(k) or OPS[k][1].startswith("V")) == CHOICES["オ"]

ok = [k for k, v in CHOICES.items() if v == CORRECT]
assert ok == ["ウ"]
