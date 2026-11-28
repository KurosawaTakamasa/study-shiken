"""
alg-0088：作業の実行順序（トポロジカルソート）
  作業1〜6の前後関係 (1,4) (3,2) (2,5) (4,5) (3,6) (5,6) を守った実行順序を、
  キュー（先に入れたものから取り出す待ち行列）を使って出力する手続 order の出力を選ぶ。

確かめ方：
  プログラムを Array（要素番号1から）で書き直して実行し、出力の並びと各選択肢を比べる。
  あわせて、各選択肢が前後関係を守った順序かどうかも関数で判定してメモに残す
  （前後関係は守っていても、このプログラムの出力とは違う、という選択肢を見分けるため）。
"""
from pseudo import Array, report

# 大域: 整数型配列の配列: after ← {{4}, {5}, {2, 6}, {5}, {6}, {}}
after = Array([Array([4]), Array([5]), Array([2, 6]), Array([5]), Array([6]), Array([])])
# 大域: 整数型の配列: cnt ← {0, 1, 0, 1, 2, 2}
cnt = Array([0, 1, 0, 1, 2, 2])


def order():
    out = []
    queue = Array([])                              # 整数型の配列: queue ← {}
    for v in range(1, 7):                          # for (v を 1 から 6 まで 1 ずつ増やす)
        if cnt[v] == 0:                            #   if (cnt[v] が 0 と等しい)
            queue.append(v)                        #     queueの末尾 に v を追加する
    while queue.length > 0:                        # while (queueの要素数 > 0)
        v = queue[1]                               #   v ← queue[1]
        queue = Array(queue.to_list()[1:])         #   queueの先頭の要素を削除する
        out.append(v)                              #   v を出力する
        for k in range(1, after[v].length + 1):    #   for (k を 1 から after[v]の要素数 まで)
            w = after[v][k]                        #     w ← after[v][k]
            cnt[w] = cnt[w] - 1                    #     cnt[w] ← cnt[w] − 1
            if cnt[w] == 0:                        #     if (cnt[w] が 0 と等しい)
                queue.append(w)                    #       queueの末尾 に w を追加する
    return out


EDGES = [(1, 4), (3, 2), (2, 5), (4, 5), (3, 6), (5, 6)]   # 問題文の前後関係


def respects(seq):
    """seq が前後関係 (a, b)（a が b より前）をすべて守っているか"""
    pos = {v: p for p, v in enumerate(seq)}
    return all(pos[a] < pos[b] for a, b in EDGES)


result = order()
print("出力", result)

OPTIONS = {
    "ア": [1, 3, 4, 2, 5, 6],
    "イ": [3, 1, 2, 4, 5, 6],
    "ウ": [1, 3, 2, 4, 6, 5],
    "エ": [1, 2, 3, 4, 5, 6],
}

correct, notes = [], {}
for mark, seq in OPTIONS.items():
    same = seq == result
    notes[mark] = (f"プログラムの出力 {result} と{'一致' if same else '不一致'}、"
                   f"前後関係を{'守る' if respects(seq) else '守らない'}")
    if same:
        correct.append(mark)
    print(mark, notes[mark])

report(correct, notes)
