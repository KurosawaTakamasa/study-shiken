# alg-0072 硬貨の最小枚数：空欄 a に各選択肢を入れて実行し、minCoins(8) と b を比べる
from pseudo import Array, report

def min_coins(amount, a):
    coins = Array([1, 4, 6])
    dp = Array([0] * amount)
    for j in range(1, amount + 1):
        dp[j] = 9999
        for k in range(1, coins.length + 1):
            c = coins[k]
            if c == j:
                dp[j] = 1
            elif c < j:
                if dp[j - c] + 1 < dp[j]:
                    dp[j] = a(dp, j, c)
    return dp[amount]

def brute(amount):   # 正しい最小枚数（全探索）
    best = 9999
    for x in range(amount // 6 + 1):
        for y in range((amount - 6 * x) // 4 + 1):
            best = min(best, x + y + (amount - 6 * x - 4 * y))
    return best

OPTIONS = {
    "ア": (lambda dp, j, c: dp[c] + 1, 2),
    "イ": (lambda dp, j, c: dp[j - c], 1),
    "ウ": (lambda dp, j, c: dp[j - c] + 1, 2),
    "エ": (lambda dp, j, c: dp[j - c] + 1, 3),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        bad = [m for m in range(1, 31) if min_coins(m, a) != brute(m)]
        v8 = min_coins(8, a)
        ok = not bad and v8 == b
        notes[mark] = f"minCoins(8)={v8}（選択肢のb {b}）、1〜30で不一致 {len(bad)} 件 例：{bad[:3]}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
