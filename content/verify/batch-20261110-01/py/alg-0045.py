"""alg-0045：平均値以上の要素の個数（data は0以上の整数だけ、と問題文で定められた版）。countAtLeastAvg({4,9,5,6,2}) を実行し、各選択肢と比べる。"""
from pseudo import Array, div, report

def count_at_least_avg(data):
    s = 0
    cnt = 0
    for i in range(1, data.length + 1):
        s = s + data[i]
    avg = div(s, data.length)
    for i in range(1, data.length + 1):
        if data[i] >= avg:
            cnt += 1
    return cnt, avg

got, avg = count_at_least_avg(Array([4, 9, 5, 6, 2]))
print("戻り値:", got, "avg:", avg)
# 境界の入力（問題文の条件どおり、0以上の整数だけ）：要素数1、すべて0、同じ値、平均がちょうど割り切れる／切り捨てが起きる
for xs in ([7], [0], [0, 0, 0], [3, 3, 3], [1, 2], [0, 10], [5, 5, 6]):
    print("境界", xs, "→ (個数, avg) =", count_at_least_avg(Array(xs)))

OPTIONS = {"ア": 2, "イ": 3, "ウ": 4, "エ": 5}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    notes[mark] = f"{v} は実行結果 {got}（合計26、平均 26÷5 の商 {avg}、5以上は 9,5,6）と{'一致' if v == got else '不一致'}"
    if v == got:
        correct.append(mark)
notes["ア"] += "（平均を5.2として「より大きい」と数えた場合の値）"
report(correct, notes)
