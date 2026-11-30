"""
sec-0066（SQL文を文字列の連結で組み立てる箇所と，利用者が書き換えられる値・ブラウザでの確認による，SQLインジェクションの点検）の確かめ用プログラム。
表1・表2の情報をデータにし，図2の点検基準で各機能を判定して，解答群のうち正解の「エ」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの誤解（隠し項目は書き換えられないと考える，ブラウザ上の確認を対策とみなす，
アプリでの確認を見ない，プレースホルダでもクッキーの値を危ないとする）から出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

# 図1：ブラウザからアプリに送られる値の出どころ
FROM_BROWSER = {"入力欄", "隠し項目", "クッキー", "URL"}

# 表1と表2をまとめたもの（項番：組立て方，値の出どころ，確認する場所，確認の内容）
FUNCS = {
    "(一)": ("連結", "入力欄", "ブラウザ", "文字数"),
    "(二)": ("プレースホルダ", "クッキー", None, None),
    "(三)": ("連結", "URL", "アプリ", "半角数字"),
    "(四)": ("連結", "隠し項目", None, None),
    "(五)": ("連結", "サーバの時刻", None, None),
    "(六)": ("連結", "入力欄", "ブラウザ", "半角数字"),
}


def vulnerable(item, hidden_is_safe=False, trust_browser=False, ignore_check=False, cookie_always=False):
    build, origin, where, what = FUNCS[item]
    if cookie_always and origin == "クッキー" and where is None:
        return True  # 誤解：プレースホルダでも確認していないクッキーの値は危ない
    if build == "プレースホルダ":
        return False  # 図2の1行目
    browser_values = FROM_BROWSER - ({"隠し項目"} if hidden_is_safe else set())
    if origin not in browser_values:
        return False  # 図2の2行目（サーバの内部で決めた値）
    if ignore_check:
        return True
    ok_places = {"アプリ", "ブラウザ"} if trust_browser else {"アプリ"}  # 図2の4行目
    return not (where in ok_places and what == "半角数字")  # 図2の3行目


def answer_set(**kw):
    return "，".join(k for k in FUNCS if vulnerable(k, **kw))


CHOICES = {
    "ア": "(一)",
    "イ": "(一)，(四)",
    "ウ": "(一)，(六)",
    "エ": "(一)，(四)，(六)",
    "オ": "(一)，(三)，(四)，(六)",
    "カ": "(一)，(二)，(四)，(六)",
}
answer = answer_set()
assert [k for k, v in CHOICES.items() if v == answer] == ["エ"]
assert answer_set(hidden_is_safe=True, trust_browser=True) == CHOICES["ア"]  # 隠し項目は安全・ブラウザの確認を信じた
assert answer_set(trust_browser=True) == CHOICES["イ"]  # ブラウザ上の確認を対策とみなした
assert answer_set(hidden_is_safe=True) == CHOICES["ウ"]  # 隠し項目は書き換えられないと考えた
assert answer_set(ignore_check=True) == CHOICES["オ"]  # アプリでの確認を見なかった
assert answer_set(cookie_always=True) == CHOICES["カ"]  # プレースホルダでもクッキーの値を危ないとした
