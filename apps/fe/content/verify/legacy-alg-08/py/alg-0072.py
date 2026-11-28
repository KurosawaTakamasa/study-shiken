"""
alg-0072 の検証：動的計画法（硬貨の最小枚数）

■ 問題の要約
  1円・4円・6円の硬貨で、ちょうど amount 円を払うときの最小枚数を返す関数 minCoins。
  dp[j] に「j 円を払う最小枚数」を j の小さい順に入れていく。
  空欄 a（dp[j] に入れる式）と、空欄 b（minCoins(8) の戻り値）の組合せを選ぶ。

■ 確かめ方
  1. 擬似言語を一行ずつ Python に書き直し、空欄 a に各選択肢の式を入れて実行する。
  2. 「正しい最小枚数」は、プログラムとは別に、硬貨の組合せを全部試す力ずくの方法で求める（brute_min）。
  3. a の式で 1〜30 円すべての最小枚数が正しく求まり、かつ minCoins(8) が b と一致する選択肢を「条件を満たす」とする。
"""
from pseudo import Array, report

COINS = [1, 4, 6]


def min_coins(amount, a):
    """空欄 a に選択肢の式（関数 a(dp, j, c)）を入れた minCoins。戻り値は dp[amount]"""
    coins = Array([1, 4, 6])                    # 整数型の配列: coins ← {1, 4, 6}
    dp = Array([0] * amount)                    # 整数型の配列: dp ← {amount個の 0}
    for j in range(1, amount + 1):              # for (j を 1 から amount まで 1 ずつ増やす)
        dp[j] = 9999                            #   dp[j] ← 9999
        for k in range(1, coins.length + 1):    #   for (k を 1 から coinsの要素数 まで 1 ずつ増やす)
            c = coins[k]                        #     c ← coins[k]
            if c == j:                          #     if (c が j と等しい)
                dp[j] = 1                       #       dp[j] ← 1
            elif c < j:                         #     elseif (c < j)
                if dp[j - c] + 1 < dp[j]:       #       if (dp[j − c] + 1 < dp[j])
                    dp[j] = a(dp, j, c)         #         dp[j] ← [a]
    return dp[amount]                           # return dp[amount]


def brute_min(amount):
    """正しい最小枚数を、各硬貨の枚数を全部試して求める（プログラムとは独立した答え）"""
    best = None
    for x in range(amount + 1):            # 6円の枚数
        for y in range(amount + 1):        # 4円の枚数
            rest = amount - 6 * x - 4 * y  # 残りは1円で払う
            if rest < 0:
                continue
            n = x + y + rest
            best = n if best is None or n < best else best
    return best


# 解答群（a の式, b の値）。表の行の順にア〜エ
OPTIONS = {
    "ア": (lambda dp, j, c: dp[c] + 1, 2),
    "イ": (lambda dp, j, c: dp[j - c], 1),
    "ウ": (lambda dp, j, c: dp[j - c] + 1, 2),
    "エ": (lambda dp, j, c: dp[j - c] + 1, 3),
}

AMOUNTS = list(range(1, 31))   # 境界（1円＝要素数1、硬貨と同じ額 4・6）や 8 円（問題の例）を含む

correct, notes = [], {}
expected = {m: brute_min(m) for m in AMOUNTS}
for mark, (a, b) in OPTIONS.items():
    try:
        got = {m: min_coins(m, a) for m in AMOUNTS}
        wrong = [m for m in AMOUNTS if got[m] != expected[m]]
        v8 = got[8]
        ok = (not wrong) and v8 == b
        notes[mark] = (f"minCoins(8)={v8}（記述の b={b}）、"
                       f"最小枚数が違う額={wrong[:8]}{'…' if len(wrong) > 8 else ''}"
                       f"（例：7円→{got[7]}、正しくは{expected[7]}）")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)

print("正しい最小枚数（1〜12円）:", [expected[m] for m in range(1, 13)])
for k, v in notes.items():
    print(k, v)
report(correct, notes)
