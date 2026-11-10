"""
alg-0099：窓口の待ち時間の合計を求める関数 totalWait
  対応を始める時刻 start の式（空欄 a）と、arrive={0,2,3,9,10}, service={4,3,2,1,5} のときの戻り値（空欄 b）。
確かめ方：
  1) 空欄 a に各選択肢の式を入れたプログラムを書き直して実行する。
  2) それとは別に、「1分ずつ時計を進めて窓口の様子をまねる」素直なシミュレーションで、正しい待ち時間の
     合計を求める（プログラムの式を使わない独立した答え）。
  3) 選択肢の式が、問題の例と境界の入力（客1人、待ちなし、全員同時刻に到着、ちょうど終わる時刻に到着）
     のすべてで正しい答えを出し、かつ b の値が問題の例の正しい答えと一致するものを選ぶ。
"""
import random
from pseudo import Array, report


def total_wait(arrive, service, start_expr):
    """○整数型: totalWait(整数型の配列: arrive, 整数型の配列: service)  start_expr は空欄 a の式"""
    finish = 0                                  # 整数型: finish ← 0
    wait = 0                                    # 整数型: wait ← 0
    for i in range(1, arrive.length + 1):       # for (i を 1 から arriveの要素数 まで 1 ずつ増やす)
        start = start_expr(arrive[i], finish)   #   start ← （空欄 a）
        wait = wait + (start - arrive[i])       #   wait ← wait + (start − arrive[i])
        finish = start + service[i]             #   finish ← start + service[i]
    return wait                                 # return wait


def simulate(arrive, service):
    """1分ずつ時計を進めて、窓口の様子をそのまままねる（独立した正しい答え）"""
    n = len(arrive)
    t = 0
    queue_next = 0          # 次に対応する客（到着順）
    busy_until = 0          # 窓口が空く時刻
    total = 0
    while queue_next < n:
        # 窓口が空いていて、次の客が到着済みなら対応を始める
        if t >= busy_until and t >= arrive[queue_next]:
            total += t - arrive[queue_next]
            busy_until = t + service[queue_next]
            queue_next += 1
            continue        # 同じ時刻に次の客は始められない（service≧1 なので）が、念のため再判定
        t += 1
    return total


OPTIONS = {
    "ア": (lambda a, f: a + f, 6),
    "イ": (lambda a, f: max(a, f), 6),
    "ウ": (lambda a, f: max(a, f), 8),
    "エ": (lambda a, f: min(a, f), 0),
}

EXAMPLE = ([0, 2, 3, 9, 10], [4, 3, 2, 1, 5])
CASES = [
    EXAMPLE,
    ([5], [3]),                       # 客1人
    ([0, 10, 20], [2, 2, 2]),         # 待ちなし
    ([0, 0, 0], [3, 3, 3]),           # 全員同時刻
    ([0, 4, 7], [4, 3, 1]),           # ちょうど終わる時刻に到着
]
rng = random.Random(99)
for _ in range(100):
    k = rng.randint(1, 7)
    arr = sorted(rng.randint(0, 20) for _ in range(k))
    CASES.append((arr, [rng.randint(1, 6) for _ in range(k)]))

answer_example = simulate(*EXAMPLE)
print("シミュレーションによる例の答え:", answer_example)

correct, notes = [], {}
for mark, (expr, b) in OPTIONS.items():
    got_example = total_wait(Array(EXAMPLE[0]), Array(EXAMPLE[1]), expr)
    bad = None
    for arr, srv in CASES:
        got = total_wait(Array(arr), Array(srv), expr)
        if got != simulate(arr, srv):
            bad = (arr, srv, got, simulate(arr, srv))
            break
    a_ok = bad is None
    b_ok = b == answer_example
    ok = a_ok and b_ok
    msg = f"例の戻り値 {got_example}、b={b}（正しい値 {answer_example}）"
    msg += "；式は全入力で正しい" if a_ok else f"；式が誤り：入力 {bad[0]},{bad[1]} で {bad[2]}、正しくは {bad[3]}"
    if a_ok and not b_ok:
        msg += "；b の値が実行結果と違う"
    notes[mark] = msg
    print(mark, msg)
    if ok:
        correct.append(mark)
report(correct, notes)
