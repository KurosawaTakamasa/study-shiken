"""
alg-0244（関数の開始・終了の記録から求める各関数の正味の実行時間）のトレース表を作るプログラム。
空欄 a，b に正解（total[top] + time[k] − prev + 1，time[k] + 1）を入れて，問題文の記録で netTime を動かし，
記録を1件処理するたびに，k・記録の内容・時間を加えた関数と加えた時間・st・prev・total を，トレース表の1行として出力します。
あわせて，解答群のうち正解の行だけが，(1) どんな正しい記録に対しても正味の時間を返すプログラムであり，
(2) 記述中の c が問題文の記録での戻り値と一致することを assert で確かめます（print はしません）。
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "total[top] + time[k] − prev + 1": lambda tot, t, prev: tot + t - prev + 1,
    "total[top] + time[k] − prev": lambda tot, t, prev: tot + t - prev,
}
B = {
    "time[k] + 1": lambda t: t + 1,
    "time[k]": lambda t: t,
}


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


def net_time(n, ids, starts, times, a, b, trace=False, pause_add=True):
    id_, is_start, time = Array(ids), Array(starts), Array(times)
    total = Array([0] * n)
    st = []
    prev = 0
    for k in range(1, id_.length + 1):
        added = ""
        if is_start[k]:
            if pause_add and len(st) > 0:
                top = st[-1]
                total[top] = total[top] + time[k] - prev
                added = f"関数{top}に {time[k] - prev}"
            st.append(id_[k])
            prev = time[k]
        else:
            top = st[-1]
            before = total[top]
            total[top] = A[a](total[top], time[k], prev)
            added = f"関数{top}に {total[top] - before}"
            st.pop()
            prev = B[b](time[k])
        if trace:
            ev = f"{id_[k]}，{'開始' if is_start[k] else '終了'}，{time[k]}"
            emit([k, ev, added or "なし", fmt(st), prev, fmt(total.to_list())])
    return total.to_list()


# 問題文の記録
N = 3
IDS = [1, 2, 3, 3, 2, 3, 3, 1]
STARTS = [True, True, True, False, False, True, False, False]
TIMES = [0, 2, 3, 4, 5, 7, 8, 9]

CA, CB = "total[top] + time[k] − prev + 1", "time[k] + 1"
assert net_time(N, IDS, STARTS, TIMES, CA, CB, trace=True) == [4, 2, 4]


def expected(n, ids, starts, times):
    """時刻の単位ごとに，その単位で実行中の関数（スタックの一番上）を数える素直な方法で求める"""
    total = [0] * n
    events = list(zip(ids, starts, times))
    end = times[-1]
    st = []
    j = 0
    for u in range(0, end + 1):
        while j < len(events) and events[j][1] and events[j][2] == u:
            st.append(events[j][0])
            j += 1
        total[st[-1] - 1] += 1
        while j < len(events) and (not events[j][1]) and events[j][2] == u:
            st.pop()
            j += 1
    return total


assert expected(N, IDS, STARTS, TIMES) == [4, 2, 4]


def random_log(rng):
    """入れ子に正しく呼び出される記録を作る（時刻0に関数1が開始し，最後に関数1が終了する）"""
    n = rng.randint(1, 4)
    t = 0
    ids, starts, times = [1], [True], [0]
    st = [1]
    while True:
        if len(st) < 4 and rng.random() < 0.5:
            f = rng.randint(1, n)
            t += rng.randint(0, 2) if starts[-1] else rng.randint(1, 2)
            ids.append(f); starts.append(True); times.append(t); st.append(f)
        else:
            f = st.pop()
            t += rng.randint(0, 2)
            ids.append(f); starts.append(False); times.append(t)
            if not st:
                break
    # 終了の次の開始は，終了の時刻より後にする（同じ単位は使えないため）
    fixed_t = []
    last_end = -1
    cur = 0
    for s, tm in zip(starts, times):
        cur = max(cur, tm)
        if s and last_end >= cur:
            cur = last_end + 1
        fixed_t.append(cur)
        if not s:
            last_end = cur
    return n, ids, starts, fixed_t


rng = random.Random(244)
LOGS = [random_log(rng) for _ in range(400)]


def program_ok(a, b):
    return all(net_time(*lg, a, b) == expected(*lg) for lg in LOGS)


INCLUSIVE = [10, 4, 4]       # 呼び出した関数の時間も呼出し元に含めた（全体の時間）
NO_PAUSE_ADD = net_time(N, IDS, STARTS, TIMES, CA, CB, pause_add=False)  # 中断した関数に時間を加え忘れた（開始のときに加えない）

CHOICES = {
    "ア": ("total[top] + time[k] − prev", "time[k]", "{5, 2, 2}"),
    "イ": ("total[top] + time[k] − prev", "time[k] + 1", "{3, 1, 2}"),
    "ウ": ("total[top] + time[k] − prev + 1", "time[k]", "{6, 3, 4}"),
    "エ": ("total[top] + time[k] − prev + 1", "time[k] + 1", fmt(INCLUSIVE)),
    "オ": ("total[top] + time[k] − prev + 1", "time[k] + 1", fmt(NO_PAUSE_ADD)),
    "カ": ("total[top] + time[k] − prev + 1", "time[k] + 1", "{4, 2, 4}"),
}
CORRECT_C = fmt(net_time(N, IDS, STARTS, TIMES, CA, CB))
assert [k for k, (a, b, c) in CHOICES.items() if program_ok(a, b) and c == CORRECT_C] == ["カ"]
assert len(set(CHOICES.values())) == len(CHOICES)

# 誤りの選択肢の根拠（choiceNotes）：ア・ウ・イは，その空欄の組合せで動かしたときの戻り値（プログラムが誤り）
for key in ["ア", "イ", "ウ"]:
    a, b, c = CHOICES[key]
    assert fmt(net_time(N, IDS, STARTS, TIMES, a, b)) == c
    assert not program_ok(a, b)
# エ・オは，プログラムは正しいが，戻り値を取り違えたもの
assert fmt(INCLUSIVE) == "{10, 4, 4}"
assert fmt(NO_PAUSE_ADD) == "{1, 1, 4}"
