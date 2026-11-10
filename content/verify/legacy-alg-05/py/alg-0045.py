"""
alg-0045（平均値以上の要素の個数）の検証
問題の要約：countAtLeastAvg は配列の平均（÷ の商なので整数に切り捨て）を求め，
            それ以上の要素の個数を返す。countAtLeastAvg({4, 9, 5, 6, 2}) の戻り値を選ぶ。
確かめ方：擬似言語を Array（要素番号は1から）と div で書き直して実行し，戻り値を選択肢と比べる。
          境界の入力（要素数1，同じ値の並び，負の数）でも試す。
"""
from pseudo import Array, div, report


def countAtLeastAvg(data):
    s = 0                                  # 整数型: s ← 0
    cnt = 0                                # 整数型: cnt ← 0
    for i in range(1, data.length + 1):    # for (i を 1 から dataの要素数 まで 1 ずつ増やす)
        s = s + data[i]                    #   s ← s + data[i]
    avg = div(s, data.length)              # avg ← s ÷ dataの要素数 の商
    for i in range(1, data.length + 1):    # for (i を 1 から dataの要素数 まで 1 ずつ増やす)
        if data[i] >= avg:                 #   if (data[i] ≧ avg)
            cnt = cnt + 1                  #     cnt ← cnt + 1
    return cnt                             # return cnt


for x in [[4, 9, 5, 6, 2], [7], [3, 3, 3], [-1, -2]]:
    print(x, "->", countAtLeastAvg(Array(x)))

# 合計 26，26 ÷ 5 の商 = 5。5 以上は 9, 5, 6 の3個
result = countAtLeastAvg(Array([4, 9, 5, 6, 2]))
OPTIONS = {"ア": 2, "イ": 3, "ウ": 4, "エ": 5}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = (result == v)
    notes[mark] = f"選択肢 {v}，実行結果 {result}（avg = 26÷5 の商 = 5）→ {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
notes["ア"] += "（平均を 5.2 として「より大きい」で数えると 9, 6 の2個になるが，商なので avg=5）"
report(correct, notes)
