"""
sec-0025：個人情報の利用目的（受験者の立場で解いた検証用プログラム）

問題の要約：
  図1の方針（利用目的は 発送／問合せ対応／新商品案内（同意者のみ）、第三者提供は
  利用目的の達成に必要な委託を除き本人の同意なしでは行わない）に対して、
  表1の (一)〜(五) のうち方針に反するものだけを全て挙げた組合せを選ぶ。

確かめ方：
  表1の各利用を (目的, 同意の有無, 第三者提供か, 委託か) のデータに書き写し、
  図1の1・2の判定関数で違反かどうかを調べて、全選択肢と比べる。
"""
from pseudo import report

PURPOSES = {"発送", "問合せ対応", "新商品案内"}  # 図1の1

ROWS = {
    "(一)": dict(purpose="新商品案内", consent=True, third_party=False, outsourcing=False),
    "(二)": dict(purpose="新商品案内", consent=False, third_party=False, outsourcing=False),
    "(三)": dict(purpose="問合せ対応", consent=False, third_party=False, outsourcing=False),
    # (四) 提携先の旅行会社が「自社の」広告メールを送る → A社の利用目的のための委託ではない第三者提供
    "(四)": dict(purpose="他社の広告", consent=False, third_party=True, outsourcing=False),
    # (五) 配送を委託している運送会社へ渡す → 利用目的（発送）の達成に必要な委託
    "(五)": dict(purpose="発送", consent=False, third_party=True, outsourcing=True),
}

def violates(r):
    # 図1の1：目的外の利用は違反。新商品案内は同意した顧客に限る
    if r["purpose"] not in PURPOSES:
        return True
    if r["purpose"] == "新商品案内" and not r["consent"]:
        return True
    # 図1の2：委託を除き、本人の同意なく第三者に提供しない
    if r["third_party"] and not r["outsourcing"] and not r["consent"]:
        return True
    return False

violated = {k for k, r in ROWS.items() if violates(r)}
print("違反した項番：", sorted(violated))

OPTIONS = {
    "ア": {"(二)"}, "イ": {"(二)", "(四)"}, "ウ": {"(二)", "(四)", "(五)"},
    "エ": {"(二)", "(五)"}, "オ": {"(四)"}, "カ": {"(四)", "(五)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == violated
    notes[mark] = "一致" if ok else f"不一致（不足 {sorted(violated - s)}、余分 {sorted(s - violated)}）"
    if ok:
        correct.append(mark)
report(correct, notes)
