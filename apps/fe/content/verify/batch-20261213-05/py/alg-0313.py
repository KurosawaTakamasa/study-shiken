# alg-0313：在庫の移り変わり。プログラムをそのまま実行して出力を比べる。
from pseudo import Array, report

demand = Array([12, 10, 6, 4, 6, 8, 4, 6, 6, 4])
stock, due, cnt = 40, 0, 0
for d in range(1, demand.length + 1):
    if d == due:
        stock += 30
        due = 0
    stock -= demand[d]
    if stock < 20 and due == 0:
        due = d + 3
        cnt += 1
    print(f"{d}日目 stock={stock} due={due} cnt={cnt}")
out = (cnt, stock)

OPTIONS = {"ア": (1, 4), "イ": (2, 4), "ウ": (2, 34), "エ": (3, 64)}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == out
    notes[m] = f"{v}：実行結果 {out} と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
