"""
alg-0048（繰返しの回数：コラッツの操作）の検証
問題の要約：n ← 6 から始め，偶数なら2で割り，奇数なら3倍して1を足す。n が1になるまでの回数 cnt を出力する。
確かめ方：擬似言語を div・mod を使って書き直して実行し，出力を選択肢と比べる。
          途中の n の値も表示して，回数の数え方（ループ1回ごとに cnt を1増やす）を確かめる。
"""
from pseudo import div, mod, report


def run(start):
    n = start                  # 整数型: n ← 6
    cnt = 0                    # 整数型: cnt ← 0
    trace = [n]
    while n > 1:               # while (n > 1)
        if mod(n, 2) == 0:     #   if (n mod 2 が 0 と等しい)
            n = div(n, 2)      #     n ← n ÷ 2 の商
        else:                  #   else
            n = n * 3 + 1      #     n ← n × 3 + 1
        cnt = cnt + 1          #   cnt ← cnt + 1
        trace.append(n)
    return cnt, trace          # cnt の値を出力する


# 境界：n=1 ならループに入らず 0，n=2 なら 1
for st in [1, 2, 6]:
    print(st, "->", run(st))

result, trace = run(6)
OPTIONS = {"ア": 6, "イ": 7, "ウ": 8, "エ": 9, "オ": 16}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = (result == v)
    notes[mark] = f"選択肢 {v}，実行結果 {result}（n の変化 {trace}）→ {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
notes["エ"] += "（数列の項数 9 を答えると誤り。cnt は操作の回数）"
notes["オ"] += "（途中の最大値 16 で，回数ではない）"
report(correct, notes)
