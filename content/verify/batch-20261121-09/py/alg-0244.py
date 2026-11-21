# alg-0244：netTime を書き写し，空欄 a・b に各選択肢を入れて表の記録で実行する。
# 正しい答えは「単位ごとに実行中の関数を数える」素朴な計算（brute）とも比べる。
from pseudo import Array, report


def net_time(n, ids, is_start, time, a, b):
    total = Array([0] * n)
    st = Array([])
    prev = 0
    for k in range(1, ids.length + 1):
        if is_start[k]:
            if st.length > 0:
                top = st[st.length]
                total[top] = total[top] + time[k] - prev
            st.append(ids[k])
            prev = time[k]
        else:
            top = st[st.length]
            total[top] = a(total[top], time[k], prev)
            st.remove_last()
            prev = b(time[k])
    return total.to_list()


def brute(n, recs):
    # 単位 t ごとに，実行中の関数（スタックの一番上）を数える
    total = [0] * (n + 1)
    st = []
    end = recs[-1][2]
    events = {}
    for f, s, t in recs:
        events.setdefault(t, []).append((f, s))
    for t in range(end + 1):
        for f, s in events.get(t, []):   # 単位 t の初めの開始
            if s:
                st.append(f)
        total[st[-1]] += 1
        for f, s in events.get(t, []):   # 単位 t の終わりの終了
            if not s:
                st.pop()
    return total[1:]


RECS = [(1, True, 0), (2, True, 2), (3, True, 3), (3, False, 4), (2, False, 5),
        (3, True, 7), (3, False, 8), (1, False, 9)]
# 境界：再帰（自分自身の呼出し）と，同じ時刻に終了して次が開始
RECS2 = [(1, True, 0), (1, True, 1), (1, False, 1), (2, True, 2), (2, False, 2), (1, False, 3)]
CASES = [(3, RECS), (2, RECS2)]

A1 = lambda tot, t, prev: tot + t - prev
A2 = lambda tot, t, prev: tot + t - prev + 1
B1 = lambda t: t
B2 = lambda t: t + 1
OPTIONS = {
    "ア": (A1, B1, [5, 2, 2]),
    "イ": (A2, B1, [6, 3, 4]),
    "ウ": (A2, B2, [10, 4, 4]),
    "エ": (A2, B2, [4, 2, 4]),
    "オ": (A2, B2, [1, 1, 4]),
    "カ": (A1, B2, [3, 1, 2]),
}
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        res = []
        for n, recs in CASES:
            ids = Array([r[0] for r in recs]); st = Array([r[1] for r in recs]); tm = Array([r[2] for r in recs])
            res.append(net_time(n, ids, st, tm, a, b))
        exp = [brute(n, recs) for n, recs in CASES]
        ab_ok = res == exp
        c_ok = c == res[0] == exp[0]
        ok = ab_ok and c_ok
        notes[mark] = f"表の記録の結果 {res[0]}（正しい値 {exp[0]}），境界 {res[1]}（正しい値 {exp[1]}），c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
