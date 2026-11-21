"""
sec-0053（ログイン中の利用者に，意図しない要求を送らせる攻撃と，画面に埋め込む値の照合）の確かめ。
図1（確認値による対策）・表1（機能ごとの導入の状況）・表2（B氏のWebブラウザから送られた要求）をデータにして，
「B氏が意図していないのに処理が実行される要求」を求め，解答群のうち正解だけが一致することを assert で確かめます。
誤りの選択肢が，よくある誤解（Cookie があれば通る，確認値があれば一致しなくても通る，
未導入の機能を見落とす）をしたときの結果であることも確かめます（トレース表がないので print はしません）。
"""
PROTECTED = {"購入": True, "メール": True, "住所": False}  # 表1：対策を導入済みか

# 表2：(機能, B氏が意図したか, 要求に含まれる確認値の種類)
#   "own"＝B氏のセッションの確認値，"none"＝なし，"other"＝攻撃者のセッションの確認値
REQUESTS = {
    "(一)": ("購入", True, "own"),
    "(二)": ("購入", False, "none"),
    "(三)": ("メール", False, "other"),
    "(四)": ("住所", False, "none"),
    "(五)": ("住所", True, "none"),
}


def executed(func, token, mode="correct"):
    """図1の規則で処理が実行されるか（どの要求にも B氏の有効な Cookie が付いている）"""
    if mode == "cookie_only":  # Cookie があれば本人の操作と判断する
        return True
    protected = PROTECTED[func] if mode != "all_protected" else True  # 未導入の機能を見落とす
    if not protected:
        return True
    if mode == "any_token":  # 確認値があれば一致しなくても通る
        return token != "none"
    return token == "own"


def answer(mode="correct"):
    return [k for k, (f, intended, t) in REQUESTS.items() if not intended and executed(f, t, mode)]


CORRECT = answer()
assert CORRECT == ["(四)"], CORRECT

CHOICES = {
    "ア": ["(四)"],
    "イ": ["(三)", "(四)"],
    "ウ": ["(二)", "(三)", "(四)"],
    "エ": ["(四)", "(五)"],
    "オ": [],
}
assert answer("any_token") == CHOICES["イ"]
assert answer("cookie_only") == CHOICES["ウ"]
assert answer("all_protected") == CHOICES["オ"]
# エ：B氏自身が送った (五) を「確認値がない」ことだけで意図していないと判断した場合
assert [k for k, (f, i, t) in REQUESTS.items() if (not i or t == "none") and executed(f, t)] == CHOICES["エ"]
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ア"]
