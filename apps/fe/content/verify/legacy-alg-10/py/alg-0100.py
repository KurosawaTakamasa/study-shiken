"""
alg-0100：グループの統合（Union-Find）
  parent[k] = k のとき k はグループの代表。union(a, b) は a の代表を b の代表の子にする。
  union(1,2), union(3,4), union(2,4), union(5,6) の後の parent（空欄 a）と
  countGroups() の戻り値（空欄 b）の組合せを選ぶ。

確かめ方：
  プログラムをそのまま実行して parent と countGroups() を求め，各選択肢の組と比べる。
  境界として，union を呼ばない場合（7グループ）と，同じグループどうしの union（変化なし）も確かめる。
"""
from pseudo import Array, report

parent = None   # 大域: 整数型の配列: parent


def find(x):
    while parent[x] != x:        # while (parent[x] が x と等しくない)
        x = parent[x]            #   x ← parent[x]
    return x                     # return x


def union(a, b):
    ra = find(a)                 # 整数型: ra ← find(a)
    rb = find(b)                 # 整数型: rb ← find(b)
    if ra != rb:                 # if (ra が rb と等しくない)
        parent[ra] = rb          #   parent[ra] ← rb


def countGroups():
    cnt = 0                                      # 整数型: cnt ← 0
    for k in range(1, parent.length + 1):        # for (k を 1 から parentの要素数 まで 1 ずつ増やす)
        if parent[k] == k:                       #   if (parent[k] が k と等しい)
            cnt = cnt + 1                        #     cnt ← cnt + 1
    return cnt                                   # return cnt


# 境界：何もしなければ 7 グループ
parent = Array([1, 2, 3, 4, 5, 6, 7])
assert countGroups() == 7

# 問題文の手順
parent = Array([1, 2, 3, 4, 5, 6, 7])
union(1, 2); union(3, 4); union(2, 4); union(5, 6)
got_parent, got_cnt = parent.to_list(), countGroups()

# 境界：同じグループどうしの union では何も変わらない
before = parent.to_list()
union(1, 3)
assert parent.to_list() == before

OPTIONS = {
    "ア": ([2, 2, 4, 4, 6, 6, 7], 3),
    "イ": ([2, 4, 4, 4, 6, 6, 7], 3),
    "ウ": ([2, 4, 4, 4, 6, 6, 7], 4),
    "エ": ([4, 4, 4, 4, 6, 6, 7], 3),
}
correct, notes = [], {}
for m, (pa, cb) in OPTIONS.items():
    ok = (pa == got_parent) and (cb == got_cnt)
    notes[m] = f"実行結果 parent={got_parent}, countGroups={got_cnt}；選択肢 a={pa} ({'一致' if pa == got_parent else '不一致'}), b={cb} ({'一致' if cb == got_cnt else '不一致'})"
    if ok:
        correct.append(m)
report(correct, notes)
