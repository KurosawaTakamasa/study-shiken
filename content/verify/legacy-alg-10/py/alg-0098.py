"""
alg-0098：硬貨の枚数の計算
  関数 coinCount(amount) は 500・100・50・10 円の硬貨を大きい順にできるだけ使ったときの枚数の合計を返す。
  空欄は coinCount(1260) の戻り値。

確かめ方：
  プログラムをそのまま実行して coinCount(1260) を求め，解答群の値と比べる。
  あわせて境界の入力（10，500，990 など）でも，手計算どおりの枚数になることを確かめる。
"""
from pseudo import Array, div, mod, report


def coinCount(amount):
    coins = Array([500, 100, 50, 10])                # 整数型の配列: coins ← {500, 100, 50, 10}
    cnt = 0                                          # 整数型: cnt ← 0
    for k in range(1, coins.length + 1):             # for (k を 1 から coinsの要素数 まで 1 ずつ増やす)
        cnt = cnt + div(amount, coins[k])            #   cnt ← cnt + amount ÷ coins[k] の商
        amount = mod(amount, coins[k])               #   amount ← amount mod coins[k]
    return cnt                                       # return cnt


# 境界の入力の確認（10→1枚，500→1枚，990→500+4×100+50+4×10 = 10枚）
checks = {10: coinCount(10), 500: coinCount(500), 990: coinCount(990)}
assert checks == {10: 1, 500: 1, 990: 10}, checks

value = coinCount(1260)   # 500×2 + 100×2 + 50×1 + 10×1 → 6
OPTIONS = {"ア": 4, "イ": 6, "ウ": 7, "エ": 126}
correct = [m for m, v in OPTIONS.items() if v == value]
notes = {m: f"coinCount(1260) = {value}，選択肢の値 {v} → {'一致' if v == value else '不一致'}（境界確認 {checks}）"
         for m, v in OPTIONS.items()}
report(correct, notes)
