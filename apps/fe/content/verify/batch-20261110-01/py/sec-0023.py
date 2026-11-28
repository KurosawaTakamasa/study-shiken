"""sec-0023 の検証：RPO・RTO を満たす案のうち費用が最少の案を選ぶ。"""
from pseudo import report

# 表1：案 → (取得間隔[時間], 業務再開まで[時間], 年間費用[万円])
PLANS = {"P": (24, 2, 200), "Q": (0.5, 6, 400), "R": (1, 3, 500), "S": (0.25, 1, 900)}

def ok(interval, rto):
    # 注記「取得直前に発生する場合がある」→ 最悪で直前のバックアップは interval 前（直前なので interval 未満だが最悪側で比較）
    # RPO：1時間以内（ちょうど1時間を含む）
    return interval <= 1 and rto <= 4

valid = {k: v for k, v in PLANS.items() if ok(v[0], v[1])}
best = min(valid, key=lambda k: valid[k][2]) if valid else "なし"
print("要件を満たす案:", sorted(valid), "最安:", best)
OPTIONS = {"ア": "S", "イ": "P", "ウ": "Q", "エ": "なし", "オ": "R"}
correct = [m for m, v in OPTIONS.items() if v == best]
notes = {}
for m, v in OPTIONS.items():
    if v == "なし":
        notes[m] = f"要件を満たす案が {sorted(valid)} あるので誤り"
    else:
        i, t, c = PLANS[v]
        notes[m] = f"{v}: 間隔{i}h 再開{t}h 費用{c}万円 要件{'満たす' if v in valid else '満たさない'}" + ("（最安）" if v == best else "")
report(correct, notes)
