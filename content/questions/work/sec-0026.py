# sec-0026 の検証：機器ごとに種類・OSのサポート・適用までの日数（未適用は経過日数）・検証の有無をデータにして判定する。
rows = [  # 項番, サーバか, サポート中か, 適用済みか, 日数, 検証したか
    ("(一)", False, True, True, 7, None),
    ("(二)", True, True, True, 1, False),
    ("(三)", False, False, True, 14, None),  # 公開された重要な更新は全て14日以内に適用済み
    ("(四)", False, True, False, 30, None),
    ("(五)", True, True, True, 10, True),
]
def violates(r):
    _, server, supported, applied, days, tested = r
    rule1 = days > 14  # 適用済みなら適用までの日数，未適用なら経過日数
    rule2 = server and applied and not tested
    rule3 = not supported
    return rule1 or rule2 or rule3
ans = [r[0] for r in rows if violates(r)]
choices = {"ア": ["(一)", "(二)", "(三)", "(四)"], "イ": ["(二)", "(三)"], "ウ": ["(二)", "(三)", "(四)"],
           "エ": ["(二)", "(四)"], "オ": ["(三)", "(四)"], "カ": ["(三)", "(四)", "(五)"]}
hit = [c for c, v in choices.items() if v == ans]
print(ans, hit); assert hit == ["ウ"]
