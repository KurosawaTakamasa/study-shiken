"""sec-0003：クラウドストレージの共有設定。図1のルールに違反する共有だけを全て挙げた組合せを選ぶ。"""
from pseudo import report

MARKS = "アイウエオカ"
# 表1 の各行を書き写す（個人情報, 共有方法, 有効期限の日数, 部門長の承認）
TABLE = {
    "一": dict(pii=False, method="相手指定", days=14, approval=None),   # 見積書（C社向け）
    "二": dict(pii=True,  method="相手指定", days=30, approval=False),  # 展示会の来場者名簿
    "三": dict(pii=False, method="リンク公開", days=7, approval=None),  # 会社案内
    "四": dict(pii=False, method="相手指定", days=90, approval=None),   # 製品図面（D社向け）
    "五": dict(pii=True,  method="相手指定", days=20, approval=True),   # 問合せ顧客一覧（E社向け）
}

def violations(row, limit_ok=lambda d: d <= 30):
    v = []
    if row["method"] != "相手指定":            # ルール1：「相手指定」を使い，「リンク公開」は使用しない
        v.append(1)
    if not limit_ok(row["days"]):              # ルール2：有効期限までの日数は30日以下
        v.append(2)
    if row["pii"] and not row["approval"]:     # ルール3：個人情報を含むなら事前に部門長の承認
        v.append(3)
    return v

OPTIONS = [set(s) for s in [
    ["一", "三"], ["二", "三"], ["二", "三", "四"], ["二", "四", "五"], ["三", "四"], ["一", "二", "三", "四"]]]

def solve(limit_ok):
    return {k for k, r in TABLE.items() if violations(r, limit_ok)}

main = solve(lambda d: d <= 30)
# 別の読み方の確認：「30日以下」を「30日未満」と読んだら(二)の30日はどうなるか（(二)はルール3でも違反なので集合は変わらない）
alt = solve(lambda d: d < 30)
assert main == alt, (main, alt)

correct, notes = [], {}
for mark, opt in zip(MARKS, OPTIONS):
    ok = opt == main
    detail = {k: violations(TABLE[k]) for k in TABLE}
    notes[mark] = f"選択肢 {sorted(opt)} / 違反の集合 {sorted(main)} / 各項番の違反ルール {detail} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
