"""
alg-0039：隣接行列と出次数（検証用）

■ 問題の要約
  有向グラフを n 行 n 列の二次元配列 adj で表す（頂点 i から j への辺があれば adj[i, j] = 1，なければ 0）。
  関数 outDegrees(adj) は各頂点の出次数（その頂点から出ている辺の本数）を入れた配列を返す。
  ループの中の「deg[a] ← deg[a] + b」の空欄 a・b の組合せを選ぶ。

■ 確かめ方
  各選択肢を当てはめた outDegrees を，pseudo.py の Array・Array2D（要素番号は1から）で実行し，
  Python で別に数えた出次数（各行の 1 の個数）と比べる。
  入次数と出次数が違うグラフ（向きが一方通行）を必ず入れる。入次数を数える選択肢が
  「たまたま」正しく見えないようにするため。ほかに辺なし，頂点1個，自己ループ，完全グラフも試す。
"""
from pseudo import Array, Array2D, report


def out_degrees(adj, a, b):
    """擬似言語の outDegrees を書き直したもの。a は要素番号の式，b は足す値の式。"""
    n = adj.rows                                    # 整数型: n ← adjの行数
    deg = Array.of_length(n, 0)                     # 整数型の配列: deg ← {n個の 0}
    for i in range(1, n + 1):                       # for (i を 1 から n まで 1 ずつ増やす)
        for j in range(1, n + 1):                   #   for (j を 1 から n まで 1 ずつ増やす)
            deg[a(adj, i, j)] = deg[a(adj, i, j)] + b(adj, i, j)   # deg[a] ← deg[a] + b
                                                    #   endfor
                                                    # endfor
    return deg                                      # return deg


def expected(rows):
    """別の方法で求めた正しい出次数：各行の 1 の個数"""
    return [sum(r) for r in rows]


OPTIONS = {
    "ア": (lambda adj, i, j: adj[i, j], lambda adj, i, j: 1),
    "イ": (lambda adj, i, j: i,         lambda adj, i, j: 1),
    "ウ": (lambda adj, i, j: i,         lambda adj, i, j: adj[i, j]),
    "エ": (lambda adj, i, j: j,         lambda adj, i, j: adj[i, j]),
}

CASES = [
    # 1→2, 1→3, 2→3（出次数 {2,1,0}，入次数 {0,1,2}：向きの違いが出る）
    [[0, 1, 1], [0, 0, 1], [0, 0, 0]],
    # 辺なし
    [[0, 0], [0, 0]],
    # 頂点1個・自己ループ
    [[1]],
    # 頂点1個・辺なし
    [[0]],
    # 完全グラフ（自己ループなし）
    [[0, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 1, 1, 0]],
    # 星形：1 から全頂点へ
    [[0, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
    # すべて1（自己ループを含む）
    [[1, 1], [1, 1]],
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    wrong, errors = [], []
    for rows in CASES:
        try:
            got = out_degrees(Array2D(rows), a, b).to_list()
            if got != expected(rows):
                wrong.append((rows, got, expected(rows)))
        except Exception as e:
            errors.append((rows, str(e)))
    ok = not wrong and not errors
    msg = f"全{len(CASES)}件で正しい。" if ok else ""
    if wrong:
        r, g, e = wrong[0]
        msg += f"{len(wrong)}件で誤り。例：adj={r} で {g}（正しい出次数は {e}）。"
    if errors:
        msg += f"実行時エラー {len(errors)}件（adj={errors[0][0]}：{errors[0][1]}）。"
    notes[mark] = msg
    if ok:
        correct.append(mark)
    print(mark, msg)

report(correct, notes)
