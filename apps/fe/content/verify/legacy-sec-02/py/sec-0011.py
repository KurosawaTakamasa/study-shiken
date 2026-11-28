"""
sec-0011：職務の分離と権限の設定（受験者の立場で解いた検証用プログラム）

■ 問題の要約
  経費精算システム（Kシステム）の権限の付与案（表1の(一)～(五)）のうち，
  図1の方針1～3に違反しているものだけを全て挙げた組合せを選ぶ。

■ 確かめ方
  表1を Python のデータに書き写し，方針1～3をそれぞれ関数にして，
  各項番が違反しているかを判定する。違反した項番の集合と，各選択肢の集合が
  ちょうど一致するものを「条件を満たす」とする（「だけを全て」なので過不足なし）。
"""
from pseudo import report

# 表1　権限の付与案（○ を True にした）
# 役職：利用者名から読み取る（「課長」は課長以上，「担当者」「主任」は課長未満）
TABLE1 = {
    "(一)": {"利用者": "営業部の課長", "課長以上": True, "申請": True, "承認": True, "支払処理": False},
    "(二)": {"利用者": "経理部の担当者", "課長以上": False, "申請": True, "承認": False, "支払処理": True},
    "(三)": {"利用者": "経理部の課長", "課長以上": True, "申請": True, "承認": True, "支払処理": True},
    "(四)": {"利用者": "営業部の主任", "課長以上": False, "申請": True, "承認": True, "支払処理": False},
    "(五)": {"利用者": "情報システム部の担当者", "課長以上": False, "申請": True, "承認": False, "支払処理": False},
}


def violates_policy1(row):
    """[方針1] 支払処理の権限をもつ利用者には，承認の権限を与えない。"""
    return row["支払処理"] and row["承認"]


def violates_policy2(row):
    """[方針2] 承認の権限は，課長以上の役職の利用者だけに与える。"""
    return row["承認"] and not row["課長以上"]


def violates_policy3(row):
    """[方針3] 全ての従業員に申請の権限を与える。（申請の権限がなければ違反）"""
    return not row["申請"]


POLICIES = (("方針1", violates_policy1), ("方針2", violates_policy2), ("方針3", violates_policy3))
violating = set()
for no, row in TABLE1.items():
    reasons = [name for name, f in POLICIES if f(row)]
    if reasons:
        violating.add(no)
    print(no, row["利用者"], "→ 違反:", reasons or "なし")

# 解答群（grid の並び順にア～カ）
OPTIONS = {
    "ア": {"(一)", "(三)"},
    "イ": {"(一)", "(三)", "(四)"},
    "ウ": {"(一)", "(四)"},
    "エ": {"(二)", "(三)"},
    "オ": {"(三)", "(四)"},
    "カ": {"(三)", "(五)"},
}

correct, notes = [], {}
for mark, s in OPTIONS.items():
    extra = sorted(s - violating)     # 違反していないのに挙げている項番
    missing = sorted(violating - s)   # 違反しているのに挙げていない項番
    ok = not extra and not missing
    notes[mark] = f"{sorted(s)}：" + ("違反の項番と一致" if ok else f"違反でないもの {extra}／挙げ漏れ {missing}")
    if ok:
        correct.append(mark)

report(correct, notes)
