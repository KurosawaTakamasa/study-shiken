# alg-0068 力まかせ法：プログラムを書き直して実行し、戻り値と cnt を選択肢と比べる
from pseudo import report

cnt = 0
def search(t, p):
    global cnt
    n, m = len(t), len(p)
    for i in range(1, n - m + 2):
        j = 1
        while j <= m:
            cnt += 1
            if t[i + j - 2] != p[j - 1]:   # (i+j-1) 文字目、j 文字目（1から数える）
                break
            j += 1
        if j > m:
            return i
    return 0

cnt = 0
ret = search("ABABABC", "ABC")
c1 = cnt
# 境界：見つからない場合・先頭で見つかる場合
cnt = 0; r2 = search("AAA", "B"); c2 = cnt
cnt = 0; r3 = search("ABC", "ABC"); c3 = cnt
OPTIONS = {"ア": (4, 11), "イ": (5, 9), "ウ": (5, 11), "エ": (5, 21)}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a, b) == (ret, c1)
    notes[mark] = f"選択肢 (a,b)=({a},{b})、実行の結果 (戻り値,cnt)=({ret},{c1})"
    if ok:
        correct.append(mark)
notes["境界"] = f"search(AAA,B)=({r2},cnt{c2})、search(ABC,ABC)=({r3},cnt{c3})"
report(correct, notes)
