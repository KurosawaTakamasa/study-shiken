# sec-0003 の検証：図1のルールと表1をデータにし，違反する項番の組合せを求める。
rows = [  # 項番, 個人情報, 共有方法, 日数, 承認
    ("(一)", False, "相手指定", 14, None),
    ("(二)", True, "相手指定", 30, False),
    ("(三)", False, "リンク公開", 7, None),
    ("(四)", False, "相手指定", 90, None),
    ("(五)", True, "相手指定", 20, True),
]
def violates(r):
    _, pii, method, days, approved = r
    rule1 = method != "相手指定"
    rule2 = days > 30          # 「30日以下」なので30日は違反しない
    rule3 = pii and not approved
    return rule1 or rule2 or rule3
ans = [r[0] for r in rows if violates(r)]
choices = {"ア": ["(一)", "(三)"], "イ": ["(二)", "(三)"], "ウ": ["(二)", "(三)", "(四)"],
           "エ": ["(二)", "(四)", "(五)"], "オ": ["(三)", "(四)"], "カ": ["(一)", "(二)", "(三)", "(四)"]}
hit = [c for c, v in choices.items() if v == ans]
print(ans, hit); assert hit == ["ウ"]
