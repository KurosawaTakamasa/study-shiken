"""
alg-0068 の検証：文字列の照合（力まかせ法）
問題の要約：
  関数 search(t, p) は，t の先頭から1文字ずつずらして p と照合し，最初に現れる位置を返す
  （見つからなければ 0）。大域変数 cnt は文字どうしを比較した回数。
  cnt = 0 で search("ABABABC", "ABC") を呼んだときの戻り値 a と，呼出し後の cnt b を選ぶ。
確かめ方：
  プログラムを一行ずつ書き直して実行し，(戻り値, cnt) が各選択肢の組と一致するかを調べる。
  文字列の「k 文字目」は 1 から数えるので，文字の並びを pseudo.Array に入れて取り出す。
  あわせて，見つからない場合や p が t と同じ長さの場合などでも，プログラムが定義どおり動くことを確かめる。
"""
from pseudo import Array, report

cnt = 0                                   # 大域: 整数型: cnt ← 0


def search(t, p):
    global cnt
    T, P = Array(list(t)), Array(list(p))  # 文字の位置を 1 から数えるため Array を使う
    n = T.length                          # 整数型: n ← tの文字数
    m = P.length                          # 整数型: m ← pの文字数
    for i in range(1, n - m + 1 + 1):     # for (i を 1 から n − m + 1 まで 1 ずつ増やす)
        j = 1                             #   j ← 1
        while j <= m:                     #   while (j ≦ m)
            cnt = cnt + 1                 #     cnt ← cnt + 1
            if T[i + j - 1] != P[j]:      #     if (t の (i+j−1) 文字目 が p の j 文字目 と等しくない)
                break                     #       繰返し処理を終了する
            j = j + 1                     #     j ← j + 1
        if j > m:                         #   if (j > m)
            return i                      #     return i
    return 0                              # return 0


def run(t, p):
    global cnt
    cnt = 0
    r = search(t, p)
    return r, cnt


result = run("ABABABC", "ABC")
print("search(\"ABABABC\", \"ABC\") →", result)

# 境界の入力でも，戻り値が Python の str.find と一致することを確かめる（プログラムの書き直しの確認）
for t, p in [("ABABABC", "ABC"), ("ABC", "ABC"), ("AAAA", "B"), ("A", "A"), ("ABAB", "BAB"), ("XYZ", "XYW")]:
    r, c = run(t, p)
    assert r == t.find(p) + 1, (t, p, r)
    print(f"  {t!r},{p!r} → 戻り値 {r}, cnt {c}")

OPTIONS = {"ア": (4, 11), "イ": (5, 9), "ウ": (5, 11), "エ": (5, 21)}
correct, notes = [], {}
for mark, pair in OPTIONS.items():
    ok = pair == result
    notes[mark] = f"選択肢 (a,b)={pair}／実行結果 (戻り値, cnt)={result} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)

report(correct, notes)
