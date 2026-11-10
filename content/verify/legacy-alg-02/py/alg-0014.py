"""
alg-0014：二重ループの実行回数
  n = 5 で、i を 1〜n、j を i〜n と動かし、(i × j) mod 2 が 0（積が偶数）のときに
  cnt を 1 増やす。出力される cnt の値を解答群（6, 9, 15, 19, 25）から選ぶ問題。

確かめ方：
  擬似言語のプログラムを1行ずつ Python に書き直して実行し、出力された値と各選択肢を比べる。
  ついでに、別の数え方（i ≦ j の組 15 個から、両方とも奇数の組を引く）でも同じ値になるかを確かめる。
"""
from pseudo import mod, report


def run(n):
    """擬似言語のプログラムを書き直したもの。cnt を返す（＝「cnt の値を出力する」）"""
    cnt = 0                                   # 整数型: cnt ← 0
    for i in range(1, n + 1):                 # for (i を 1 から n まで 1 ずつ増やす)
        for j in range(i, n + 1):             #   for (j を i から n まで 1 ずつ増やす)
            if mod(i * j, 2) == 0:            #     if ((i × j) mod 2 が 0 と等しい)
                cnt = cnt + 1                 #       cnt ← cnt + 1
    return cnt                                # cnt の値を出力する


result = run(5)                               # 整数型: n ← 5
print(f"n = 5 のときの出力 = {result}")

# 別の数え方で確認：i ≦ j の組の数 − (i, j ともに奇数で i ≦ j の組の数)
def other_way(n):
    pairs = n * (n + 1) // 2
    odd = (n + 1) // 2                        # 1〜n の奇数の個数
    return pairs - odd * (odd + 1) // 2

for n in (1, 2, 3, 4, 5, 6):
    print(f"n = {n}: プログラム {run(n)}、別の数え方 {other_way(n)}")
    assert run(n) == other_way(n)

OPTIONS = {"ア": 6, "イ": 9, "ウ": 15, "エ": 19, "オ": 25}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    if v == result:
        correct.append(mark)
        notes[mark] = f"{v}：実行結果 {result} と一致"
    else:
        notes[mark] = f"{v}：実行結果 {result} と不一致"
notes["ウ"] += "（15 は i ≦ j の組の総数で、偶数の判定をしない場合の値）"
notes["オ"] += "（25 は 5 × 5 で、j を 1 から回した場合の組の総数）"
report(correct, notes)
