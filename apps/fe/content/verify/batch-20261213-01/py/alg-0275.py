# alg-0275 税込み価格の端数処理：taxDiff をそのまま実行して出力を選択肢と比べる
from pseudo import Array, div, report

def taxDiff(prices, rate):
    byItem, total = 0, 0
    for i in range(1, prices.length + 1):
        byItem += div(prices[i] * (100 + rate), 100)
        total += prices[i]
    byTotal = div(total * (100 + rate), 100)
    return (byItem, byTotal - byItem)

out = taxDiff(Array([198, 298, 95, 150]), 8)
OPTIONS = {"ア": (798, 2), "イ": (798, 3), "ウ": (800, -2), "エ": (801, -1)}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = exp == out
    notes[mark] = f"実行結果 {out}、選択肢 {exp}"
    if ok: correct.append(mark)
report(correct, notes)
