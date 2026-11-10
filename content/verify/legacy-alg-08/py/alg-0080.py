"""
alg-0080：各行の最大値（受験者の立場で解いた検証）

■ 問題の要約
  rowMax(m) は二次元配列 m の各行の最大値を、行の順に配列に入れて返す。負の値も含まれる。
  内側の for は j = 2 から始まるので、mx の初期値（空欄）は「その行の1列目」でなければならないはず。
■ 確かめ方
  空欄に各選択肢を入れて実行し、Python の max で独立に求めた答えと比べる。
  入力：負の値だけの行、1列だけ、行数と列数が違う（i が列数を超える）、最大値が1列目にある行、など。
"""
from pseudo import Array, Array2D, report


def rowMax(m, init):                          # ○整数型の配列: rowMax(整数型の二次元配列: m)
    result = Array([])                        #   result ← {}
    for i in range(1, m.rows + 1):            #   for (i を 1 から mの行数 まで 1 ずつ増やす)
        mx = init(m, i)                       #     mx ← {{}}
        for j in range(2, m.cols + 1):        #     for (j を 2 から mの列数 まで)（終了値<開始値なら実行しない）
            if m[i, j] > mx:                  #       if (m[i, j] > mx)
                mx = m[i, j]                  #         mx ← m[i, j]
        result.append(mx)                     #     resultの末尾 に mx を追加する
    return result                             #   return result


OPTIONS = {
    "ア": lambda m, i: m[1, 1],
    "イ": lambda m, i: 0,
    "ウ": lambda m, i: m[1, i],
    "エ": lambda m, i: m[i, 1],
}
CASES = [
    [[3, 1, 2], [-5, -2, -9], [7, 8, 1]],   # 負の値だけの行あり
    [[9, 1], [2, 3]],                       # 1行目の1列目が大きい（ア が誤る）
    [[-4], [-1], [-7]],                     # 1列だけ・3行（ウ は m[1,2] で範囲外）
    [[-3, -8, -1]],                         # 1行だけ・負の値
    [[5, 5, 5], [5, 5, 5]],                 # 同じ値
]

correct, notes = [], {}
for mark, init in OPTIONS.items():
    res = []
    ok = True
    for c in CASES:
        want = [max(r) for r in c]
        try:
            got = rowMax(Array2D(c), init).to_list()
        except Exception as e:
            res.append(f"{c}: 実行時エラー（{e}）")
            ok = False
            continue
        if got != want:
            ok = False
            res.append(f"{c}: {got}（正しくは {want}）")
    notes[mark] = "全部の入力で一致" if ok else "；".join(res)
    if ok:
        correct.append(mark)
report(correct, notes)
