# sec-0021 の検証：取扱いを「送付」「持出し（自宅への持ち帰りを含む）」に分け，区分ごとのルールで判定する。
rows = [  # 項番, 区分, 行為, 暗号化, 部長の承認
    ("(一)", "極秘", "送付", True, None),
    ("(二)", "社外秘", "送付", True, None),
    ("(三)", "公開", "送付", False, None),
    ("(四)", "極秘", "持出し", None, True),  # 自宅への持ち帰り＝社外への持出し
    ("(五)", "社外秘", "送付", False, None),
]
def violates(r):
    _, level, act, enc, appr = r
    if level == "極秘":
        return act == "送付" or (act == "持出し" and not appr)
    if level == "社外秘":
        return act == "送付" and not enc
    return False
ans = [r[0] for r in rows if violates(r)]
choices = {"ア": ["(一)"], "イ": ["(一)", "(三)", "(五)"], "ウ": ["(一)", "(四)", "(五)"],
           "エ": ["(一)", "(五)"], "オ": ["(二)", "(五)"], "カ": ["(四)", "(五)"]}
hit = [c for c, v in choices.items() if v == ans]
print(ans, hit); assert hit == ["エ"]
