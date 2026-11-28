"""
alg-0024：計数ソート（空欄 a・b の組合せ）
  1以上5以下の整数だけの配列 data を、値ごとの個数 cnt を数えてから、
  1から順に個数の分だけ result に追加して整列する。
  例：data={3,1,3,2} → cnt={1,1,2,0,0}、{1,2,3,3} を返す。
確かめ方：
  countingSort を擬似言語どおりに書き直し、a・b に各選択肢を入れて、例と境界の入力
  （要素数1、空、同じ値の並び、1〜5すべて、要素数が5より少ない／多い）で、Python の sorted の結果と比べる。
  範囲外の番号（data[i] で i が要素数を超えるなど）は Array がエラーにする。
"""
from pseudo import Array, report


def counting_sort(data, a, b):
    # ○整数型の配列: countingSort(整数型の配列: data)
    cnt = Array.of_length(5, 0)            # 整数型の配列: cnt ← {5個の 0}
    result = Array([])                     # 整数型の配列: result ← {}（要素数0の配列）
    for i in range(1, data.length + 1):    # for (i を 1 から dataの要素数 まで 1 ずつ増やす)
        cnt[data[i]] = cnt[data[i]] + 1    #   cnt[data[i]] ← cnt[data[i]] + 1
    for i in range(1, 5 + 1):              # for (i を 1 から 5 まで 1 ずつ増やす)
        # for (j を 1 から a まで 1 ずつ増やす)（終了値 < 開始値なら実行しない＝range が空になる）
        for j in range(1, a(data, cnt, i) + 1):
            result.append(b(data, cnt, i))  #   resultの末尾 に b を追加する
    return result                          # return result


OPTIONS = {
    "ア": (lambda d, c, i: c[i], lambda d, c, i: i),      # a=cnt[i],  b=i
    "イ": (lambda d, c, i: c[i], lambda d, c, i: c[i]),   # a=cnt[i],  b=cnt[i]
    "ウ": (lambda d, c, i: d[i], lambda d, c, i: i),      # a=data[i], b=i
    "エ": (lambda d, c, i: d[i], lambda d, c, i: c[i]),   # a=data[i], b=cnt[i]
}

CASES = [
    [3, 1, 3, 2],                       # 問題文の例
    [4],                                # 要素数1
    [],                                 # 空
    [2, 2, 2, 2, 2, 2],                 # 同じ値の並び（要素数6 > 5）
    [5, 4, 3, 2, 1],                    # 1〜5すべて（逆順）
    [5, 1, 5, 1, 3, 3, 2, 4, 4, 5],     # 要素数10
    [1, 1],
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    got = []
    ok = True
    for x in CASES:
        try:
            r = counting_sort(Array(x), a, b).to_list()
            got.append(r)
            if r != sorted(x):
                ok = False
        except Exception as e:          # 範囲外の番号などは「誤り」の根拠になる
            got.append(f"エラー({type(e).__name__}: {e})")
            ok = False
    notes[mark] = f"結果 {got}"
    print(mark, ok, got)
    if ok:
        correct.append(mark)

report(correct, notes)
