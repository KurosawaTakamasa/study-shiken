"""
alg-0072（動的計画法〈硬貨の最小枚数〉minCoins）のトレース表を作るプログラム。
正解のウ（a は dp[j − c] + 1）を入れて minCoins(8) を動かし，j ごとに，
1円・4円・6円の硬貨を最後に使った場合の枚数の候補と，決まった dp[j] を1行ずつ JSON の配列で出力する。
（c ＝ j のときは 1枚，c > j のときは使えないので「－」）
"""
import json

from pseudo import Array


def min_coins(amount, rows):
    coins = Array([1, 4, 6])
    dp = Array([0] * amount)
    for j in range(1, amount + 1):
        dp[j] = 9999
        cand = []
        for k in range(1, coins.length + 1):
            c = coins[k]
            if c == j:
                dp[j] = 1
                cand.append("1")
            elif c < j:
                cand.append(str(dp[j - c] + 1))
                if dp[j - c] + 1 < dp[j]:
                    dp[j] = dp[j - c] + 1  # a
            else:
                cand.append("－")
        rows.append([str(j)] + cand + [str(dp[j])])
    return dp[amount]


rows = []
assert min_coins(8, rows) == 2
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
