# alg-0043（階段の上り方の数え上げ）のトレース表を作る確かめのプログラム。
# 空欄 a に正解ウ（dp[i − 1] + dp[i − 2] + dp[i − 3]）を入れて ways(6) を動かし、
# 開始時と繰返しの1回ごとに i・追加した値の計算・dp を1行の JSON の配列で print する。
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def fmt(a: Array) -> str:
    return "{" + ", ".join(str(v) for v in a) + "}"


def ways(n: int) -> int:
    dp = Array([1, 2, 4])
    print(json.dumps(["開始", "－", fmt(dp)], ensure_ascii=False))
    for i in range(4, n + 1):
        v = dp[i - 1] + dp[i - 2] + dp[i - 3]
        dp.append(v)
        print(json.dumps([str(i), f"{dp[i - 1]} + {dp[i - 2]} + {dp[i - 3]} ＝ {v}", fmt(dp)], ensure_ascii=False))
    return dp[n]


assert ways(6) == 24  # 正解ウ（b は 24）
