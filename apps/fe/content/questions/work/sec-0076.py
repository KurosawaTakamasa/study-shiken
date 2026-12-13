"""
sec-0076（ログの保存期間・保護の社内基準と，各システムの設定の一覧を照らした適合の点検）の確かめ用プログラム。
表1（保存期間の基準），表2（システムの一覧），表3（ログの設定）をデータにし，図1の保護の基準と合わせて判定して，
解答群のうち正解の「ウ」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落とし（転送の間隔を見ない，システムの中の保存期間で判定する，
個人情報を扱わないシステムにも3年を当てはめる，「以上」をちょうどの日数では満たさないとする）から出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

# 図1：日数への換算（1か月は30日，1年は365日）
YEAR, MONTH = 365, 30


def required_days(log_type, personal, always_3y=False):
    """表1：ログの種類と，個人情報を扱うかどうかから，必要な保存期間（日）を求める"""
    if log_type == "認証ログ":
        return 1 * YEAR
    if log_type == "操作ログ":
        return 3 * YEAR if (personal or always_3y) else 1 * YEAR
    if log_type == "通信ログ":
        return 6 * MONTH
    raise ValueError(log_type)


# 表2：システム →（個人情報を扱うか，記録するログの種類）
SYSTEMS = {
    "勤怠システム": (True, "操作ログ"),
    "顧客管理システム": (True, "操作ログ"),
    "社内掲示板": (False, "操作ログ"),
    "ファイアウォール": (False, "通信ログ"),
    "プロキシサーバ": (False, "通信ログ"),
    "認証サーバ": (True, "認証ログ"),
}

# 表3：項番 →（システム，システムの中での保存（日），ログ収集サーバでの保存（日），転送の間隔（時間），時刻の同期）
SETTINGS = {
    "(一)": ("勤怠システム", 90, 1100, 24, True),
    "(二)": ("顧客管理システム", 1095, 730, 24, True),
    "(三)": ("社内掲示板", 30, 400, 24, True),
    "(四)": ("ファイアウォール", 30, 180, 24 * 7, True),
    "(五)": ("プロキシサーバ", 60, 200, 1, False),
    "(六)": ("認証サーバ", 14, 365, 1, True),
}


def nonconforming(item, skip_transfer=False, use_local=False, both_stores=False, always_3y=False, strict_more=False):
    system, local_days, server_days, interval_hours, synced = SETTINGS[item]
    personal, log_type = SYSTEMS[system]
    need = required_days(log_type, personal, always_3y)
    days = local_days if use_local else server_days  # 図1：ログ収集サーバでの保存期間で判定する
    if both_stores:
        days = min(local_days, server_days)  # 誤解：システムの中でも保存期間を満たす必要がある
    if (days <= need) if strict_more else (days < need):
        return True
    if not skip_transfer and interval_hours > 24:
        return True  # 図1：1日に1回以上転送する
    if not synced:
        return True  # 図1：時刻を同期する
    return False


def answer_set(**kw):
    return "，".join(k for k in SETTINGS if nonconforming(k, **kw))


CHOICES = {
    "ア": "(二)，(五)",
    "イ": "(四)，(五)",
    "ウ": "(二)，(四)，(五)",
    "エ": "(一)，(二)，(四)，(五)",
    "オ": "(二)，(三)，(四)，(五)",
    "カ": "(二)，(四)，(五)，(六)",
}
answer = answer_set()
assert [k for k, v in CHOICES.items() if v == answer] == ["ウ"]
assert required_days("操作ログ", True) == 1095 and required_days("通信ログ", False) == 180
assert answer_set(skip_transfer=True) == CHOICES["ア"]  # 転送の間隔（1週間に1回）を見落とした
# イ：顧客管理システムを，システムの中の保存期間（1,095日）で適合とした（ほかの項目は正しく判定）
assert "，".join(k for k in SETTINGS if nonconforming(k, use_local=(k == "(二)"))) == CHOICES["イ"]
# エ：勤怠システムを，システムの中の保存期間（90日）も満たす必要があると考えて不適合とした（ほかの項目は正しく判定）
assert "，".join(k for k in SETTINGS if nonconforming(k, both_stores=(k == "(一)"))) == CHOICES["エ"]
assert answer_set(always_3y=True) == CHOICES["オ"]  # 個人情報を扱わない社内掲示板にも3年を当てはめた
assert answer_set(strict_more=True) == CHOICES["カ"]  # ちょうど365日・180日では「以上」を満たさないとした（(四)はもともと不適合）
