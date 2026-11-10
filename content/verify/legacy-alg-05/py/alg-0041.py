"""
alg-0041：エラトステネスのふるい（空欄 a・b の組合せ）

関数 primes(n) は n 以下の素数を昇順に並べた配列を返す。
候補として残っている i について，「i より大きい i の倍数」を候補から外す。
空欄 a（最初に外す数）と b（次に外す数）に解答群の組を入れて実行し，
素直に割り算で求めた素数の一覧（正解の基準）と一致するかを，いろいろな n で確かめる。
"""
from pseudo import Array, report


def primes(n, a, b):
    """空欄 a・b に選択肢の式（関数）を入れた primes。戻り値は Array。"""
    isP = Array.of_length(n, True)       # 論理型の配列: isP ← {n個の true}
    result = Array([])                   # 整数型の配列: result ← {}
    isP[1] = False                       # isP[1] ← false
    for i in range(2, n + 1):            # for (i を 2 から n まで 1 ずつ増やす)
        if isP[i] == True:               #   if (isP[i] が true と等しい)
            j = a(i)                     #     j ← a
            steps = 0
            while j <= n:                #     while (j ≦ n)
                isP[j] = False           #       isP[j] ← false
                j = b(j, i)              #       j ← b
                steps += 1
                if steps > 10000:        # 無限ループの見張り（j が増えない選択肢のため）
                    raise RuntimeError("無限ループ")
    for i in range(1, n + 1):            # for (i を 1 から n まで 1 ずつ増やす)
        if isP[i] == True:               #   if (isP[i] が true と等しい)
            result.append(i)             #     resultの末尾 に i を追加する
    return result                        # return result


def expected(n):
    """正解の基準：割り算で一つずつ素数かどうかを調べる（ふるいとは別の方法）"""
    return [k for k in range(2, n + 1) if all(k % d != 0 for d in range(2, k))]


OPTIONS = {
    "ア": (lambda i: i, lambda j, i: j + i),
    "イ": (lambda i: i + 1, lambda j, i: j + i),
    "ウ": (lambda i: i * i, lambda j, i: j + 1),
    "エ": (lambda i: i * i, lambda j, i: j + i),
    "オ": (lambda i: i * i, lambda j, i: j * i),
}
# 問題文に例はないので，境界（n=2,3,4）と，倍数の取りこぼしが出る大きさ（6 や 12 を含む n）で試す
# レビューで追加：2〜60 のすべての n でも確かめる（素数の2乗 4,9,25,49 の境界を含む）
NS = sorted(set([2, 3, 4, 10, 30, 50] + list(range(2, 61))))

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = True
    got_all = {}
    for n in NS:
        try:
            got = primes(n, a, b).to_list()
        except Exception as e:
            got = f"エラー：{e}"
        got_all[n] = got
        if got != expected(n):
            ok = False
    notes[mark] = f"n=10 → {got_all[10]}，n=30 → {got_all[30]}，期待 n=10 → {expected(10)}。{'全 n で一致' if ok else '一致しない n がある'}"
    if ok:
        correct.append(mark)
    print(mark, got_all)
report(correct, notes)
