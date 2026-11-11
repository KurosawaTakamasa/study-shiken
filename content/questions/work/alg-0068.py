"""
alg-0068（文字列の照合〈力まかせ法〉search）のトレース表を作るプログラム。
search("ABABABC", "ABC") を動かし，文字を1回比べるごとに i，j，t の文字，p の文字，結果，cnt を
1行ずつ JSON の配列で出力する。戻り値 5，cnt 11（正解のウ）になることも確かめる。
"""
import json

cnt = 0


def search(t, p, rows):
    global cnt
    n = len(t)
    m = len(p)
    for i in range(1, n - m + 2):  # i を 1 から n − m + 1 まで
        j = 1
        while j <= m:
            cnt = cnt + 1
            tc = t[i + j - 2]  # t の (i + j − 1) 文字目（Python の文字列は0からなので −1 する）
            pc = p[j - 1]  # p の j 文字目
            same = tc == pc
            rows.append([str(i), str(j), tc, pc, "等しい" if same else "等しくない → 終了", str(cnt)])
            if not same:
                break
            j = j + 1
        if j > m:
            return i
    return 0


rows = []
assert search("ABABABC", "ABC", rows) == 5
assert cnt == 11
for row in rows:
    print(json.dumps(row, ensure_ascii=False))
