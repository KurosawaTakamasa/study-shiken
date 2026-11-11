# alg-0160：ラウンドロビン方式によるタスクの処理
# プログラムをそのまま書き直して実行し、戻り値と α の行の実行回数を数え、各選択肢と比べる。
from pseudo import Array, report

def round_robin(need_list, q):
    need = Array(need_list)
    n = need.length
    finish = Array.of_length(n, 0)
    queue = Array([])
    time = 0
    count = 0
    for t in range(1, n + 1):
        queue.append(t)
    while queue.length > 0:
        count += 1                 # α の行
        t = queue[1]
        queue.remove_first()
        run = q if need[t] > q else need[t]
        time += run
        need[t] = need[t] - run
        if need[t] > 0:
            queue.append(t)
        else:
            finish[t] = time
    return finish.to_list(), count

got, cnt = round_robin([5, 2, 7, 3], 3)
print("例:", got, cnt)
# 境界の入力（参考）
for case in [([1], 3), ([3], 3), ([4], 3), ([3, 3], 3), ([1, 1, 1], 1)]:
    print("境界", case, round_robin(*case))

OPTIONS = {
    "ア": ([5, 7, 14, 17], 4),
    "イ": ([13, 5, 17, 11], 6),
    "ウ": ([13, 5, 17, 11], 7),
    "エ": ([13, 5, 17, 11], 8),
    "オ": ([11, 5, 17, 13], 7),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = (a == got and b == cnt)
    notes[mark] = f"a={a}（実行結果 {got} と{'一致' if a == got else '不一致'}）、b={b}（α の実行回数 {cnt} と{'一致' if b == cnt else '不一致'}）"
    if ok:
        correct.append(mark)
report(correct, notes)
