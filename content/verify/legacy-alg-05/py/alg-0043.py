"""
alg-0043：動的計画法（階段の上り方）の検証

■ 問題の要約
  n 段の階段を 1・2・3 段ずつ上る上り方の数を返す関数 ways。
  dp ← {1, 2, 4}（1段・2段・3段の答え）から始め、i = 4 … n について
  dp の末尾に空欄 a の式を追加し、dp[n] を返す。空欄 b は ways(6) の戻り値。

■ 確かめ方
  1. 上り方を「全部数え上げる」素朴な方法（再帰で 1・2・3 段の並びを全部試す）で正しい答えを作る。
  2. 空欄 a に各選択肢の式を入れた ways を、pseudo.py の Array（要素番号は1から）で実行し、
     n = 1 〜 12 で素朴な方法と一致するか、さらに ways(6) が選択肢の b と一致するかを調べる。
  a と b の両方が正しい組合せだけを「条件を満たす」とする。
"""
from pseudo import Array, report


def brute(n):
    """n 段をちょうど上り切る 1・2・3 段の並びを全部数える（正しい答えの基準）"""
    if n == 0:
        return 1                     # 上り切った：1通り
    return sum(brute(n - s) for s in (1, 2, 3) if n - s >= 0)


def ways(n, a):
    """空欄 a に選択肢の式（関数 a(dp, i)）を入れた ways"""
    dp = Array([1, 2, 4])            # 整数型の配列: dp ← {1, 2, 4}
    for i in range(4, n + 1):        # for (i を 4 から n まで 1 ずつ増やす)
        dp.append(a(dp, i))          #   dpの末尾 に (a) を追加する
    return dp[n]                     # return dp[n]


A2 = lambda dp, i: dp[i - 1] + dp[i - 2]
A3 = lambda dp, i: dp[i - 1] + dp[i - 2] + dp[i - 3]
OPTIONS = {"ア": (A2, 16), "イ": (A3, 13), "ウ": (A3, 24), "エ": (A3, 44)}

expected = [brute(n) for n in range(1, 13)]
print("素朴な数え上げ n=1..12:", expected)

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [ways(n, a) for n in range(1, 13)]
        w6 = ways(6, a)
        a_ok = got == expected
        b_ok = (w6 == b) and (b == brute(6))
        notes[mark] = f"ways(1..12)={got}（基準と{'一致' if a_ok else '不一致'}）、ways(6)={w6}、選択肢の b={b}（正しい値 {brute(6)} と{'一致' if b == brute(6) else '不一致'}）"
        ok = a_ok and b_ok
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    print(mark, notes[mark])
    if ok:
        correct.append(mark)
report(correct, notes)
