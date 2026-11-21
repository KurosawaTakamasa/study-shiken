"""
sec-0058（新しく使いたい外部のサービスの，審査の基準による利用の可否）の確かめ。
図1（審査の基準）と表1（申請）をデータにして，基準どおりに利用を認められる申請を求め，
解答群のうち正解の組合せだけが一致すること，誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます。
（トレース表はないので，何も print しません。）
"""

# 図1：機密区分ごとに必要な条件（区分が高いほど条件が増える）
ENC, JP, LOG, ERASE = "通信の暗号化", "保存場所が国内", "利用の記録の取得", "契約の終了のときの消去"
REQUIRED = {
    "公開": {ENC},
    "社外秘": {ENC, JP, ERASE},
    "秘": {ENC, JP, ERASE, LOG},
}

# 表1：項番 → (扱う情報の機密区分（図1の定義から決まるもの）, 満たしている条件)
APPLY = {
    "(一)": ("公開", {ENC, LOG}),  # 既に公開した広告の画像
    "(二)": ("社外秘", {ENC, JP, ERASE}),  # 社内の会議の録音
    "(三)": ("秘", {ENC, JP, ERASE}),  # 顧客の氏名とメールアドレスを含む回答
    "(四)": ("社外秘", {ENC, LOG, ERASE}),  # 発表前の広告の原稿（保存場所は国外）
    "(五)": ("秘", {ENC, JP, LOG}),  # 広告主から預かった発売前の商品の写真
}


def result(lowest_only=False, ignore=None, misread=None):
    """
    基準に従って利用を認められる申請を「(一)，(二)」の形で返す。
    lowest_only … 全ての申請を「公開」の条件だけで判断した（誤り）
    ignore      … 条件の一つを見落とした（誤り）
    misread     … {項番: 取り違えた区分}（誤り）
    """
    ok = []
    for k, (level, has) in APPLY.items():
        if misread and k in misread:
            level = misread[k]
        need = REQUIRED["公開"] if lowest_only else REQUIRED[level]
        if ignore:
            need = need - {ignore}
        if need <= has:
            ok.append(k)
    return "，".join(ok)


CORRECT = result()
assert CORRECT == "(一)，(二)"

CHOICES = {
    "ア": "(一)",
    "イ": "(一)，(二)",
    "ウ": "(一)，(二)，(三)",
    "エ": "(一)，(二)，(四)",
    "オ": "(一)，(二)，(五)",
    "カ": "(一)，(二)，(三)，(四)，(五)",
}
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["イ"]
assert result(misread={"(二)": "秘"}) == CHOICES["ア"]  # 社内の会議の録音を「秘」と取り違えた
assert result(ignore=LOG) == CHOICES["ウ"]  # 利用の記録の条件を見落とした
assert result(misread={"(四)": "公開"}) == CHOICES["エ"]  # 発表前の原稿を「公開」と取り違えた
assert result(ignore=ERASE) == CHOICES["オ"]  # データの消去の条件を見落とした
assert result(lowest_only=True) == CHOICES["カ"]  # 「公開」の条件（暗号化）だけで判断した
