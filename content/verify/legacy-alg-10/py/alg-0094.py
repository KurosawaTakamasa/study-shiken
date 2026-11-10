"""
alg-0094：整列済み配列の重複の除去
  関数 dedup は昇順の配列 data から同じ値を一つずつにして先頭から詰め，残った個数を返す。
  例：{2, 2, 3, 5, 5, 5} → 先頭3要素が {2, 3, 5}，3 を返す。空欄は比べる相手の要素番号。

確かめ方：
  各選択肢を空欄に入れて実行し，戻り値 k と先頭 k 要素が正しい答えと一致するかを，
  問題文の例と境界の入力（要素数1，全部同じ，重複なし，偶数個・奇数個）で調べる。
  範囲の外の番号（k+1 が要素数を超えるなど）は Array が PseudoIndexError を出す。
"""
from pseudo import Array, report


def dedup(data, blank):
    k = 1                                            # 整数型: k ← 1
    for i in range(2, data.length + 1):              # for (i を 2 から dataの要素数 まで 1 ずつ増やす)
        if data[i] != data[blank(k, i)]:             #   if (data[i] が data[{{}}] と等しくない)
            k = k + 1                                #     k ← k + 1
            data[k] = data[i]                        #     data[k] ← data[i]
    return k                                         # return k


OPTIONS = {
    "ア": lambda k, i: k + 1,
    "イ": lambda k, i: k,
    "ウ": lambda k, i: i,
    "エ": lambda k, i: 1,
}

CASES = [
    [2, 2, 3, 5, 5, 5],      # 問題文の例
    [7],                     # 要素数1
    [4, 4, 4, 4],            # 全部同じ
    [1, 2, 3, 4, 5],         # 重複なし（奇数個）
    [1, 1, 2, 3, 3, 4],      # 偶数個
    [1, 2, 2, 3, 3, 3, 9],
]


def expected(x):
    out = []
    for v in x:
        if not out or out[-1] != v:
            out.append(v)
    return out


correct, notes = [], {}
for mark, blank in OPTIONS.items():
    results, ok = [], True
    for x in CASES:
        data = Array(x)
        try:
            k = dedup(data, blank)
            head = [data[j] for j in range(1, k + 1)]
            results.append((k, head))
            if head != expected(x):
                ok = False
        except Exception as e:
            results.append(f"エラー：{e}")
            ok = False
    notes[mark] = f"結果 {results}（期待 {[expected(x) for x in CASES]}）"
    if ok:
        correct.append(mark)
report(correct, notes)
