"""
alg-0032 のトレース表を作るプログラム（作成役の確かめ用）。
問題文に例の呼出しがないため，解説で使っている区間の端の得点 {0, 9, 10, 99, 100} を scores として
関数 histogram（空欄に正解「scores[i] ÷ 10 の商 + 1」を入れたもの）を動かし，
繰返しの1回ごとの i・scores[i]・k・cnt[k] を1行の JSON の配列で出力する。
"""
import json
from pseudo import Array, div

scores = Array([0, 9, 10, 99, 100])
cnt = Array.of_length(11, 0)
for i in range(1, scores.length + 1):
    k = div(scores[i], 10) + 1  # 空欄の正解
    cnt[k] = cnt[k] + 1
    print(json.dumps([str(i), str(scores[i]), str(div(scores[i], 10)), str(k), str(cnt[k])], ensure_ascii=False))
assert cnt.to_list() == [2, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1]
