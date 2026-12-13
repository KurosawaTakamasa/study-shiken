"""
sec-0073（Web アプリケーションの画面の一覧で，利用者が決められる値をそのまま画面に出している箇所の点検）の確かめ用プログラム。
表1（画面の項目）と表2（値を受け取るときの処理）をデータにし，図2の点検基準で各項目を判定して，
解答群のうち正解の「エ」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落とし（文字列を取り除く処理を対策とみなす，リンク先もエスケープだけでよいとする，
管理者だけの画面を対象外とする，半角数字の確認を見ない，保存された値は全て危ないとする）から出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

# 表1：項番 →（見る人，出す値，出す場所，出し方）
ITEMS = {
    "(一)": ("誰でも", "検索語", "本文", "エスケープなし"),
    "(二)": ("誰でも", "講師の紹介文", "本文", "エスケープあり"),
    "(三)": ("誰でも", "口コミの本文", "本文", "エスケープなし"),
    "(四)": ("予約した会員", "参加人数", "本文", "エスケープなし"),
    "(五)": ("誰でも", "講師のWebサイトのURL", "リンク先", "エスケープあり"),
    "(六)": ("管理者だけ", "問合せの件名", "本文", "エスケープなし"),
}

# 表2：値 →（保存してから出すか，サーバ側の処理）
VALUES = {
    "検索語": (False, "文字数の確認"),
    "講師の紹介文": (True, "なし"),
    "口コミの本文": (True, "文字列を取り除く"),
    "参加人数": (True, "半角数字だけ"),
    "講師のWebサイトのURL": (True, "文字数の確認"),
    "問合せの件名": (True, "なし"),
}


def vulnerable(item, strip_ok=False, link_escape_ok=False, admin_out=False, ignore_digits=False, stored_always=False):
    viewer, value, place, how = ITEMS[item]
    stored, check = VALUES[value]
    if admin_out and viewer == "管理者だけ":
        return False  # 誤解：管理者だけが見る画面は対象外（図2の(4)に反する）
    if stored_always and stored and check == "なし":
        return True  # 誤解：確認せずに保存した値は，エスケープして出しても危ない
    if check == "半角数字だけ" and not ignore_digits:
        return False  # 図2の(3)
    if check == "文字列を取り除く" and strip_ok:
        return False  # 誤解：特定の文字列を取り除く処理を対策とみなす
    if how == "エスケープなし":
        return True
    if place == "本文":
        return False  # 図2の(1)
    # リンク先：エスケープに加えて，https:// で始まることの確認が要る（図2の(2)）
    return not link_escape_ok


def answer_set(**kw):
    return "，".join(k for k in ITEMS if vulnerable(k, **kw))


CHOICES = {
    "ア": "(一)，(三)，(五)",
    "イ": "(一)，(三)，(六)",
    "ウ": "(一)，(五)，(六)",
    "エ": "(一)，(三)，(五)，(六)",
    "オ": "(一)，(三)，(四)，(五)，(六)",
    "カ": "(一)，(二)，(三)，(五)，(六)",
}
answer = answer_set()
assert [k for k, v in CHOICES.items() if v == answer] == ["エ"]
assert answer_set(admin_out=True) == CHOICES["ア"]  # 管理者だけが見る画面を対象外にした
assert answer_set(link_escape_ok=True) == CHOICES["イ"]  # リンク先もエスケープだけでよいとした
assert answer_set(strip_ok=True) == CHOICES["ウ"]  # 文字列を取り除く処理を対策とみなした
assert answer_set(ignore_digits=True) == CHOICES["オ"]  # 半角数字の確認を見ずに，エスケープなしを全て脆弱性ありとした
assert answer_set(stored_always=True) == CHOICES["カ"]  # 確認せずに保存した値は，エスケープして出しても危ないとした
