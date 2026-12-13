"""
sec-0075（認証アプリの入った端末を紛失したときの，登録の無効化と再登録の手順）の確かめ用プログラム。
表2（従業員の登録情報）と表3（ヘルプデスクの対応の記録）をデータにし，図1の手順と表1の本人確認の方法に照らして，
解答群のうち正解の「オ」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落とし（無効化の保留を見落とす，特権IDの例外を見落とす，24時間の期限を日付だけで見る，
かけ直した先の電話番号を登録と照らさない）から出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""
from datetime import datetime, timedelta

# 表2：従業員 →（特権ID，登録された電話番号の末尾4桁）
STAFF = {
    "D氏": (False, "2210"),
    "E氏": (False, "4471"),
    "F氏": (True, "3058"),
    "G氏": (False, "6692"),
    "H氏": (False, "1384"),
    "J氏": (False, "7725"),
}


def t(day, hm):
    h, m = hm.split(":")
    return datetime(2026, 12, day, int(h), int(m))


# 表3：項番 →（従業員，連絡を受けた日時，無効にした日時，連絡と同時に無効にしたか，
#               本人確認の方法，かけ直した番号，一時コードの発行，再登録）
RECORDS = {
    "(一)": ("D氏", t(1, "9:10"), t(1, "9:12"), True, "対面", None, t(1, "9:20"), t(1, "16:40")),
    "(二)": ("E氏", t(1, "13:00"), t(1, "13:03"), True, "電話", "9036", t(1, "13:20"), t(1, "14:00")),
    "(三)": ("F氏", t(2, "10:00"), t(2, "10:02"), True, "上長の承認", None, t(2, "11:00"), t(2, "11:30")),
    "(四)": ("G氏", t(2, "9:00"), t(2, "9:05"), True, "電話", "6692", t(2, "9:30"), t(3, "10:30")),
    "(五)": ("H氏", t(2, "15:30"), t(2, "15:33"), True, "上長の承認", None, t(2, "16:00"), t(3, "11:00")),
    "(六)": ("J氏", t(3, "14:00"), t(3, "17:30"), False, "電話", "7725", t(4, "9:00"), t(4, "9:20")),
}


def violates(item, skip_disable=False, skip_privilege=False, skip_expiry=False, skip_phone=False, next_day_ng=False):
    who, told, disabled, at_once, method, called, issued, used = RECORDS[item]
    privileged, phone = STAFF[who]
    if not skip_disable and not at_once:
        return True  # 図1(1)：連絡を受けたら，本人確認の前に直ちに無効にする
    if not skip_phone and method == "電話" and called != phone:
        return True  # 表1：登録された電話番号にかけ直す
    if not skip_privilege and privileged and method != "対面":
        return True  # 図1(4)：特権IDをもつ従業員は対面に限る
    if next_day_ng:
        if used.date() != issued.date():
            return True  # 誤解：発行の翌日に使ったら，全て期限切れ
    elif not skip_expiry and used - issued > timedelta(hours=24):
        return True  # 図1(3)：一時コードは発行から24時間
    return False


def answer_set(**kw):
    return "，".join(k for k in RECORDS if violates(k, **kw))


CHOICES = {
    "ア": "(二)，(三)，(四)",
    "イ": "(二)，(三)，(六)",
    "ウ": "(二)，(四)，(六)",
    "エ": "(三)，(四)，(六)",
    "オ": "(二)，(三)，(四)，(六)",
    "カ": "(二)，(三)，(四)，(五)，(六)",
}
answer = answer_set()
assert [k for k, v in CHOICES.items() if v == answer] == ["オ"]
# 一時コードを使うまでの時間：(四) は 25時間，(五) は 19時間
assert RECORDS["(四)"][7] - RECORDS["(四)"][6] == timedelta(hours=25)
assert RECORDS["(五)"][7] - RECORDS["(五)"][6] == timedelta(hours=19)
assert answer_set(skip_disable=True) == CHOICES["ア"]  # 無効化を保留したことを見落とした
assert answer_set(skip_expiry=True) == CHOICES["イ"]  # 24時間の期限を見落とした
assert answer_set(skip_privilege=True) == CHOICES["ウ"]  # 特権IDをもつ従業員の例外を見落とした
assert answer_set(skip_phone=True) == CHOICES["エ"]  # かけ直した番号を，登録された番号と照らさなかった
assert answer_set(next_day_ng=True) == CHOICES["カ"]  # 発行の翌日に使ったものを，全て期限切れとした
