"""
alg-0036：重複する値の除去（検証用）

■ 問題の要約
  関数 unique(data) は，1以上100以下の整数の配列 data から，同じ値が2回目以降に現れた要素を
  取り除いた配列を，元の並び順のまま返す。例：unique({3, 1, 3, 2, 1}) → {3, 1, 2}。
  seen[v] は「値 v が既に現れたか」を表す。空欄 a（if の条件）と b（記録する処理）の組合せを選ぶ。

■ 確かめ方
  各選択肢を当てはめた unique を，pseudo.py の Array（要素番号は1から）で実行し，
  Python で別に作った正しい答え（最初に現れた値だけを順に残す）と比べる。
  問題文の例に加え，空の配列，要素1個，同じ値の並び，1 と 100 を含む並び，
  要素数が100を超える配列（seen[i] を使う選択肢が範囲の外になるか）などで試す。
"""
from pseudo import Array, report


def unique(data, a, b):
    """擬似言語の unique を書き直したもの。a は条件（関数），b は記録の処理（関数）。"""
    seen = Array.of_length(100, False)      # 論理型の配列: seen ← {100個の false}
    out = Array()                           # 整数型の配列: out ← {}   // 要素数0の配列
    for i in range(1, data.length + 1):     # for (i を 1 から dataの要素数 まで 1 ずつ増やす)
        if a(seen, data, i):                #   if ([a])
            out.append(data[i])             #     outの末尾 に data[i] を追加する
            b(seen, data, i)                #     [b]
                                            #   endif
                                            # endfor
    return out                              # return out


def expected(values):
    """別の方法で求めた正しい答え：最初に現れた値だけを，並び順のまま残す"""
    res = []
    for v in values:
        if v not in res:
            res.append(v)
    return res


def set_seen(seen, idx, value):
    seen[idx] = value


OPTIONS = {
    "ア": (lambda seen, d, i: seen[d[i]] == False, lambda seen, d, i: set_seen(seen, d[i], True)),
    "イ": (lambda seen, d, i: seen[d[i]] == False, lambda seen, d, i: set_seen(seen, i, True)),
    "ウ": (lambda seen, d, i: seen[d[i]] == True,  lambda seen, d, i: set_seen(seen, d[i], False)),
    "エ": (lambda seen, d, i: seen[i] == False,    lambda seen, d, i: set_seen(seen, i, True)),
}

CASES = [
    [3, 1, 3, 2, 1],            # 問題文の例 → {3, 1, 2}
    [],                         # 空
    [7],                        # 要素1個
    [5, 5, 5, 5],               # 同じ値の並び
    [1, 100, 1, 100, 50],       # 最小・最大の値
    [1, 2, 3, 4],               # 重複なし
    [2, 1, 2, 1],               # 値と要素番号が重なる並び
    [4, 3, 2, 1, 1, 2, 3, 4],
    [(k % 7) + 1 for k in range(120)],   # 要素数が100を超える
]
assert expected([3, 1, 3, 2, 1]) == [3, 1, 2]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    results, wrong, errors = [], [], []
    for values in CASES:
        try:
            got = unique(Array(values), a, b).to_list()
            results.append(got)
            if got != expected(values):
                wrong.append((values, got, expected(values)))
        except Exception as e:
            errors.append((len(values), str(e)))
    ok = not wrong and not errors
    try:
        ex = unique(Array([3, 1, 3, 2, 1]), a, b)
    except Exception as e:
        ex = f"エラー {e}"
    msg = f"例 unique({{3,1,3,2,1}}) → {ex}。"
    if ok:
        msg += f"全{len(CASES)}件で正しい。"
    if wrong:
        v, g, e = wrong[0]
        msg += f"{len(wrong)}件で誤り。例：{v[:10]} で {g[:10]}（正しくは {e[:10]}）。"
    if errors:
        msg += f"実行時エラー {len(errors)}件（要素数 {errors[0][0]}：{errors[0][1]}）。"
    notes[mark] = msg
    if ok:
        correct.append(mark)
    print(mark, msg)

report(correct, notes)
