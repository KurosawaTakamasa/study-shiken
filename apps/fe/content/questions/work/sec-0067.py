"""
sec-0067（利用者のグループ・端末の登録・接続元を条件にした，上から順に調べるアクセス制御の規則によるログインの可否）の確かめ用プログラム。
表1〜表4をデータにし，表1の規則を順番の小さい方から調べて最初に一致した処理を求め，
拒否されるもの（a）と多要素認証を求められるもの（b）の組合せが，解答群のうち正解の「ウ」だけと一致することを assert で確かめます。
誤りの選択肢が，それぞれの誤解（規則の順番を無視する，登録を取り消した端末を登録済みとする，
順番1の「社外から」を読み落とす）から出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

OFFICE_IP = "198.51.100.10"

GROUP = {"B氏": "一般", "C氏": "管理者", "D氏": "一般", "E氏": "管理者"}  # 表2
TERMINAL = {  # 表3
    "T01": "登録済み",
    "T02": "登録済み",
    "T03": "未登録",
    "T04": "取消し",
    "T05": "登録済み",
    "T06": "登録済み",
}
LOGINS = {  # 表4
    "(一)": ("B氏", "T01", "198.51.100.10"),
    "(二)": ("C氏", "T02", "203.0.113.25"),
    "(三)": ("D氏", "T03", "198.51.100.10"),
    "(四)": ("E氏", "T05", "198.51.100.10"),
    "(五)": ("B氏", "T04", "203.0.113.40"),
    "(六)": ("D氏", "T06", "192.0.2.77"),
}


def decide(user, term, ip, ignore_order=False, revoked_is_registered=False, rule1_any_place=False):
    admin = GROUP[user] == "管理者"
    registered = TERMINAL[term] == "登録済み" or (revoked_is_registered and TERMINAL[term] == "取消し")
    inside = ip == OFFICE_IP
    # 表1（順番，条件，処理）。上から順に調べ，最初に一致した処理を返す
    rules = [
        (1, admin and (not inside or rule1_any_place), "拒否"),
        (2, registered and inside, "許可"),
        (3, registered and not inside, "多要素"),
        (4, not registered, "拒否"),
    ]
    if ignore_order:
        rules = rules[1:] + rules[:1]  # 誤解：例外の規則（順番1）を後回しにした
    for _, cond, action in rules:
        if cond:
            return action
    raise AssertionError("どの規則にも一致しない")  # 問題文の規則で全て決まることの確認


def combo(**kw):
    res = {k: decide(*v, **kw) for k, v in LOGINS.items()}
    a = "，".join(k for k, r in res.items() if r == "拒否")
    b = "，".join(k for k, r in res.items() if r == "多要素")
    return (a, b)


CHOICES = {
    "ア": ("(三)，(五)", "(二)，(六)"),
    "イ": ("(二)，(三)", "(五)，(六)"),
    "ウ": ("(二)，(三)，(五)", "(六)"),
    "エ": ("(二)，(三)，(四)，(五)", "(六)"),
}
answer = combo()
assert [k for k, v in CHOICES.items() if v == answer] == ["ウ"]
assert combo(ignore_order=True) == CHOICES["ア"]  # 規則の順番を無視した
assert combo(revoked_is_registered=True) == CHOICES["イ"]  # 登録を取り消した端末を登録済みとした
assert combo(rule1_any_place=True) == CHOICES["エ"]  # 順番1の「社外から」を読み落とした
