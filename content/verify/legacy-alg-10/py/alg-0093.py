"""
alg-0093：和が target になる要素番号の組 i，j を探す手続 findPair
  findPair({3, 8, 1, 6, 4}, 9) で出力される文字列（空欄 a）と、呼出し後の cnt（空欄 b）を求める。
確かめ方：
  擬似言語の二重の for をそのまま書き直し（配列は1から数える Array）、出力と cnt を記録する。
  境界として、要素数1（比較なし）、組が見つからない場合、同じ値の並び でも動きを確かめる。
"""
from pseudo import Array, report

cnt = 0          # 大域: 整数型: cnt ← 0
output = []      # 「出力する」の記録


def findPair(data, target):
    """○findPair(整数型の配列: data, 整数型: target)"""
    global cnt
    n = data.length                              # 整数型: n ← dataの要素数
    for i in range(1, n - 1 + 1):                # for (i を 1 から n − 1 まで 1 ずつ増やす)
        for j in range(i + 1, n + 1):            #   for (j を i + 1 から n まで 1 ずつ増やす)
            cnt = cnt + 1                        #     cnt ← cnt + 1
            if data[i] + data[j] == target:      #     if (data[i] + data[j] が target と等しい)
                output.append(f"{i},{j}")        #       i の値 と j の値 をこの順にコンマ区切りで出力する
                return                           #       return


def run(values, target):
    """cnt を 0 にしてから呼び出し、(出力, cnt) を返す"""
    global cnt
    cnt = 0
    output.clear()
    findPair(Array(values), target)
    return list(output), cnt


# 境界の確認
print("要素数1:", run([5], 5))                 # 比較なし → ([], 0)
print("見つからない:", run([1, 2, 3], 100))     # 3C2=3 回比較 → ([], 3)
print("同じ値:", run([4, 4, 4], 8))            # 最初の組 1,2 → (['1,2'], 1)

out, c = run([3, 8, 1, 6, 4], 9)
print("問題の例:", out, c)
assert len(out) == 1
a_val = out[0]

OPTIONS = {"ア": ("1,4", 3), "イ": ("1,4", 4), "ウ": ("2,3", 3), "エ": ("2,3", 5)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a == a_val) and (b == c)
    notes[mark] = f"a=\"{a}\", b={b} → 実行結果 a=\"{a_val}\", b={c} と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
