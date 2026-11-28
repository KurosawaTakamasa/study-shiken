"""
alg-0002：二分探索のトレース
  関数 search は昇順の配列 data から target を二分探索で探し，見つかるまでの比較回数を返す
  （見つからなければ -1）。search({3, 8, 12, 17, 25, 31, 40, 46, 52}, 31) の戻り値を選ぶ。

確かめ方：
  擬似言語のプログラムを pseudo.Array（要素番号1から）で一行ずつ書き直して実行し，
  戻り値と同じ数の選択肢（ア〜オ）を選ぶ。境界の入力（要素数1，見つからない値，先頭・末尾）でも
  プログラムが期待どおり動くことを確かめる。
"""
from pseudo import Array, div, report


def search(data, target):
    # ○整数型: search(整数型の配列: data, 整数型: target)
    low = 1                          # 整数型: low ← 1
    high = data.length               # 整数型: high ← dataの要素数
    mid = None                       # 整数型: mid
    count = 0                        # 整数型: count ← 0
    trace = []                       # （確認用）mid の移り変わりを記録する
    while low <= high:               # while (low ≦ high)
        mid = div(low + high, 2)     #   mid ← (low + high) ÷ 2 の商
        count = count + 1            #   count ← count + 1
        trace.append(mid)
        if data[mid] == target:      #   if (data[mid] が target と等しい)
            return count, trace      #     return count
        elif data[mid] < target:     #   elseif (data[mid] < target)
            low = mid + 1            #     low ← mid + 1
        else:                        #   else
            high = mid - 1           #     high ← mid − 1
    return -1, trace                 # return −1


DATA = [3, 8, 12, 17, 25, 31, 40, 46, 52]
result, trace = search(Array(DATA), 31)
print("問題の呼び出し：戻り値", result, "／ 調べた mid の順", trace)
# mid=5(25<31) → low=6, mid=7(40>31) → high=6, mid=6(31) で一致 → 3回

# 境界の入力：プログラムの書き直しが正しいかの確認
print("要素数1で一致：", search(Array([5]), 5))
print("要素数1で不一致：", search(Array([5]), 4))
print("先頭：", search(Array(DATA), 3), "末尾：", search(Array(DATA), 52))
print("ない値（大きい）：", search(Array(DATA), 99), "ない値（小さい）：", search(Array(DATA), 1))

OPTIONS = {"ア": 2, "イ": 3, "ウ": 4, "エ": 5, "オ": 6}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = (v == result)
    notes[mark] = f"{v}：実行結果 {result}（mid の順 {trace}）と" + ("一致" if ok else "一致しない")
    if ok:
        correct.append(mark)
report(correct, notes)
