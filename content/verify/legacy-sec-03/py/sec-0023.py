"""
sec-0023：目標復旧時点（RPO）と目標復旧時間（RTO）（受験者の立場で解いた検証用プログラム）

問題の要約：
  図1の要件 RPO（1時間以内の時点のデータに戻せる）と RTO（4時間以内に業務再開）を
  全て満たす案のうち、年間の費用が最も少ない案を表1の P〜S から選ぶ。

確かめ方：
  表1を Python のデータに書き写す。注記「障害はバックアップの取得直前に発生する場合がある」から、
  失われうるデータの最大幅＝バックアップの取得間隔、とみなして RPO を判定する。
  要件を満たす案の中で費用が最小のものを求め、解答群の各選択肢と比べる。
"""
from pseudo import report

RPO_H, RTO_H = 1, 4   # 図1：1時間以内、4時間以内

# 表1：案 → (取得間隔[時間], 再開までの時間[時間], 年間費用[万円])
PLANS = {
    "P": (24, 2, 200),
    "Q": (0.5, 6, 400),
    "R": (1, 3, 500),
    "S": (0.25, 1, 900),
}

def meets(plan):
    interval, restore, _ = PLANS[plan]
    # 最悪の場合（取得直前の障害）に戻れるのは interval 時間前のデータ → interval ≤ RPO が必要
    return interval <= RPO_H and restore <= RTO_H

ok_plans = [p for p in PLANS if meets(p)]
for p in PLANS:
    print(p, "要件を満たす" if meets(p) else "満たさない", PLANS[p])
best = min(ok_plans, key=lambda p: PLANS[p][2]) if ok_plans else "なし"
print("最安の案：", best)

# --- レビューで追加：境界の解釈の確認（report には使わない） ---
# R の取得間隔はちょうど1時間で、RPO「1時間以内」の境界にある。
# 「以内」は一般に等号を含む（≦）が、もし「1時間未満（＜）」と読むと R は外れ、S だけが残る。
strict = [p for p in PLANS if PLANS[p][0] < RPO_H and PLANS[p][1] < RTO_H]
print("（別の解釈：＜で判定）要件を満たす案：", strict)

OPTIONS = {"ア": "S", "イ": "P", "ウ": "Q", "エ": "なし", "オ": "R"}
correct, notes = [], {}
for mark, plan in OPTIONS.items():
    ok = plan == best
    if ok:
        notes[mark] = f"{plan}：要件を満たす案 {ok_plans} の中で費用最小"
    elif plan == "なし":
        notes[mark] = f"要件を満たす案 {ok_plans} があるので誤り"
    elif not meets(plan):
        notes[mark] = f"{plan}：要件を満たさない（間隔 {PLANS[plan][0]}h、再開 {PLANS[plan][1]}h）"
    else:
        notes[mark] = f"{plan}：要件は満たすが費用 {PLANS[plan][2]} 万円で最小ではない"
    if ok:
        correct.append(mark)
report(correct, notes)
