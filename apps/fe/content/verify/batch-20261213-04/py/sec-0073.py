# sec-0073：スクリプトの埋込みの点検。表1・表2を書き写し，図2の点検基準(1)〜(5)を関数にして判定する。
from pseudo import report

# 表1（項番：出す値，出す場所，出し方）と 表2（値を受け取るときのサーバ側の処理）を合わせたもの
# check の値：'digits' = 半角数字だけか確認して拒否，'https' = https:// で始まるか確認して拒否，
#            'len' = 文字数の確認だけ，'strip' = 特定の文字列を取り除くだけ，'none' = 何もしない
ITEMS = {
    "(一)": dict(value="検索語", place="本文", escape=False, check="len"),        # 100文字以内の確認だけ
    "(二)": dict(value="講師の紹介文", place="本文", escape=True, check="none"),
    "(三)": dict(value="口コミの本文", place="本文", escape=False, check="strip"),  # <script を取り除くだけ
    "(四)": dict(value="参加人数", place="本文", escape=False, check="digits"),
    "(五)": dict(value="講師のWebサイトのURL", place="リンク先", escape=True, check="len"),  # 200文字以内の確認だけ
    "(六)": dict(value="問合せの件名", place="本文", escape=False, check="none"),  # 管理者だけが見る（基準(4)で同じに扱う）
}


def is_safe(item):
    # (1) 本文に出す項目は，エスケープありなら対策済み
    if item["place"] == "本文" and item["escape"]:
        return True
    # (2) リンク先は，エスケープあり かつ サーバ側で https:// を確認・拒否している場合に限る
    if item["place"] == "リンク先" and item["escape"] and item["check"] == "https":
        return True
    # (3) 半角数字だけかを確認して拒否している（取り除くだけの処理は含めない）
    if item["check"] == "digits":
        return True
    # (4) 見る人が限られていても同じ基準。 (5) それ以外は脆弱性あり
    return False


vulnerable = {k for k, v in ITEMS.items() if not is_safe(v)}
print("脆弱性あり", sorted(vulnerable))

OPTIONS = {
    "ア": {"(一)", "(三)", "(五)"},
    "イ": {"(一)", "(三)", "(六)"},
    "ウ": {"(一)", "(五)", "(六)"},
    "エ": {"(一)", "(三)", "(五)", "(六)"},
    "オ": {"(一)", "(三)", "(四)", "(五)", "(六)"},
    "カ": {"(一)", "(二)", "(三)", "(五)", "(六)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == vulnerable
    notes[mark] = "判定結果と一致" if ok else f"足りない {sorted(vulnerable - s)}，余分 {sorted(s - vulnerable)}"
    if ok:
        correct.append(mark)
report(correct, notes)
