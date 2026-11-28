"""
sec-0021：情報の機密区分と取扱い（受験者の立場で解いた検証用プログラム）

問題の要約：
  図1のルール（極秘：社外への送付禁止、持出しは部長の承認があれば可／社外秘：社外へ送付するなら暗号化／
  公開：制限なし）に対して、表1の (一)〜(五) のうち違反しているものだけを全て挙げた組合せを選ぶ。

確かめ方：
  表1の各行を (区分, 行為, 暗号化の有無, 部長の承認) のデータに書き写し、
  図1の区分ごとの判定関数で違反かどうかを調べ、解答群と全選択肢を比べる。
"""
from pseudo import report

# 表1 を書き写したもの
ROWS = {
    "(一)": dict(cls="極秘", act="社外送付", encrypted=True, approved=False),   # 配合表を暗号化して委託先に送付
    "(二)": dict(cls="社外秘", act="社外送付", encrypted=True, approved=False),  # 会議資料を暗号化して送付
    "(三)": dict(cls="公開", act="社外送付", encrypted=False, approved=False),   # カタログを暗号化せず送付
    "(四)": dict(cls="極秘", act="社外持出し", encrypted=False, approved=True),  # 部長の承認を得て自宅へ持ち帰り
    "(五)": dict(cls="社外秘", act="社外送付", encrypted=False, approved=False), # 見積書を暗号化せず送付
}

def violates(r):
    """図1のルールに違反していれば True"""
    if r["cls"] == "極秘":
        if r["act"] == "社外送付":
            return True                    # 「社外への送付を禁止する」（暗号化しても、委託先でも不可）
        if r["act"] == "社外持出し":
            return not r["approved"]       # 「部長の承認を得た場合だけ認める」
    if r["cls"] == "社外秘":
        if r["act"] == "社外送付":
            return not r["encrypted"]      # 「社外へ送付する場合は、ファイルを暗号化する」
    if r["cls"] == "公開":
        return False                       # 「取扱いの制限はない」
    return False

violated = {k for k, r in ROWS.items() if violates(r)}
print("違反した項番：", sorted(violated))

OPTIONS = {
    "ア": {"(一)"}, "イ": {"(一)", "(三)", "(五)"}, "ウ": {"(一)", "(四)", "(五)"},
    "エ": {"(一)", "(五)"}, "オ": {"(二)", "(五)"}, "カ": {"(四)", "(五)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == violated
    notes[mark] = "一致" if ok else f"不一致（不足 {sorted(violated - s)}、余分 {sorted(s - violated)}）"
    if ok:
        correct.append(mark)
report(correct, notes)
