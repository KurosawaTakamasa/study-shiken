"""
sec-0071（暗号鍵の定期的な交換と，古い鍵で暗号化したデータを復号できるかどうか）の確かめ用プログラム。
表1（鍵の版）・図1（鍵の管理のルール）・表2（鍵の管理の記録）・表3（ファイル）を Python に書き直し，
2026年1月1日から12月10日までを1日ずつ進めて，各ファイルがどの版で暗号化されているかを追い，
12月10日に復号できないファイルを求めて，解答群のうち正解の「エ」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落としから出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

from datetime import date, timedelta

# 表1：鍵の版（暗号化に使う期間の最初の日）
START = {"K1": date(2026, 1, 1), "K2": date(2026, 4, 1), "K3": date(2026, 7, 1), "K4": date(2026, 10, 1)}
DESTROY = {"K1": date(2026, 10, 1), "K3": date(2027, 4, 1)}  # 復号専用になった日の6か月後に廃棄
REVOKE = {"K2": date(2026, 8, 20)}  # 漏れた疑いで無効にした日
TODAY = date(2026, 12, 10)

# 表3：ファイル（項番：保存した日，保存区分，保管場所）
FILES = {
    "(一)": (date(2026, 2, 10), "長期", "サーバ"),
    "(二)": (date(2026, 2, 20), "短期", "サーバ"),
    "(三)": (date(2026, 3, 20), "長期", "テープ"),
    "(四)": (date(2026, 5, 15), "短期", "サーバ"),
    "(五)": (date(2026, 6, 5), "長期", "テープ"),
    "(六)": (date(2026, 7, 1), "長期", "テープ"),
    "(七)": (date(2026, 8, 5), "短期", "テープ"),
    "(八)": (date(2026, 9, 12), "短期", "サーバ"),
}


def version_on(day, boundary_wrong=False):
    """その日に暗号化に使う版を返す。boundary_wrong=True は，期間の最初の日を前の版と読み誤ったとき"""
    current = None
    for name, start in START.items():
        if (day > start) if boundary_wrong and name != "K1" else (day >= start):
            current = name
    return current


def cannot_decrypt(tape_monthly=False, tape_emergency=False, no_destroy=False, emergency_long_only=False, boundary_wrong=False):
    """12月10日に復号できないファイルの項番を返す。引数は読み落としを再現するためのもの"""
    result = []
    for no, (saved, kind, place) in FILES.items():
        ver = version_on(saved, boundary_wrong)
        day = saved
        while day < TODAY:
            day += timedelta(days=1)
            now_ver = version_on(day)
            # 図1(5)：無効にする直前の，緊急の再暗号化（サーバの全てのファイル）
            if ver in REVOKE and day == REVOKE[ver]:
                if (place == "サーバ" or tape_emergency or tape_monthly) and not (emergency_long_only and kind == "短期"):
                    ver = now_ver
            # 図1(4)：毎月1日の定期の再暗号化（サーバの「長期」で，復号専用の版のもの）
            if day.day == 1 and ver != now_ver and kind == "長期":
                usable = ver not in REVOKE or day < REVOKE[ver]
                if (place == "サーバ" or tape_monthly) and usable:
                    ver = now_ver
        dead = (ver in REVOKE and TODAY >= REVOKE[ver]) or (not no_destroy and ver in DESTROY and TODAY >= DESTROY[ver])
        if dead:
            result.append(no)
    return "，".join(result)


CHOICES = {
    "ア": "(二)",
    "イ": "(五)",
    "ウ": "(二)，(三)",
    "エ": "(二)，(三)，(五)",
    "オ": "(二)，(三)，(四)，(五)",
    "カ": "(二)，(三)，(五)，(六)",
}
answer = cannot_decrypt()
assert [k for k, v in CHOICES.items() if v == answer] == ["エ"]
assert cannot_decrypt(tape_monthly=True) == CHOICES["ア"]  # テープのファイルも再暗号化されると考えた
assert cannot_decrypt(no_destroy=True) == CHOICES["イ"]  # K1 の廃棄を見落とし，復号専用のままと考えた
assert cannot_decrypt(tape_emergency=True) == CHOICES["ウ"]  # 緊急の再暗号化はテープも対象と考えた
assert cannot_decrypt(emergency_long_only=True) == CHOICES["オ"]  # 緊急の再暗号化も「長期」だけが対象と考えた
assert cannot_decrypt(boundary_wrong=True) == CHOICES["カ"]  # 7月1日に保存したファイルを K2 で暗号化したと考えた
