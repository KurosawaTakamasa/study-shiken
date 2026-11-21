# alg-0244：netTime の空欄 a・b に各選択肢を入れ、表の記録で実行する。
# あわせて、単位ごとに実行中の関数を数える方法で、正味の実行時間を独立に求めて比べる。
from pseudo import Array, report

def net_time(n, id_, is_start, time, a, b):
    total = Array([0] * n)
    st = Array([])
    prev = 0
    for k in range(1, id_.length + 1):
        if is_start[k]:
            if st.length > 0:
                top = st[st.length]
                total[top] = total[top] + time[k] - prev
            st.append(id_[k])
            prev = time[k]
        else:
            top = st[st.length]
            total[top] = a(total[top], time[k], prev)
            st.remove_last()
            prev = b(time[k])
    return total.to_list()

def brute(n, recs):   # 単位 t ごとに、その単位で動いている関数を求めて数える
    end = max(t for _, _, t in recs)
    res = [0] * n
    for u in range(end + 1):
        stack = []
        for i, s, t in recs:
            if s and t <= u: stack.append(i)
            elif (not s) and t < u: stack.pop()
        if stack: res[stack[-1] - 1] += 1
    return res

TABLE = [(1, True, 0), (2, True, 2), (3, True, 3), (3, False, 4), (2, False, 5),
         (3, True, 7), (3, False, 8), (1, False, 9)]
# 境界：入れ子なし、同じ単位で開始と終了、再帰
EXTRA = [
    (1, [(1, True, 0), (1, False, 0)]),
    (2, [(1, True, 0), (2, True, 1), (2, False, 1), (1, False, 1)]),
    (1, [(1, True, 0), (1, True, 2), (1, False, 3), (1, False, 5)]),
]
A1 = lambda tot, t, prev: tot + t - prev
A2 = lambda tot, t, prev: tot + t - prev + 1
B1 = lambda t: t
B2 = lambda t: t + 1
OPTIONS = {
    "ア": (A1, B1, [5, 2, 2]), "イ": (A1, B2, [3, 1, 2]), "ウ": (A2, B1, [6, 3, 4]),
    "エ": (A2, B2, [10, 4, 4]), "オ": (A2, B2, [1, 1, 4]), "カ": (A2, B2, [4, 2, 4]),
}
def run(n, recs, a, b):
    return net_time(n, Array([r[0] for r in recs]), Array([r[1] for r in recs]), Array([r[2] for r in recs]), a, b)

ref = brute(3, TABLE)
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        got = run(3, TABLE, a, b)
        extra_ok = all(run(n, r, a, b) == brute(n, r) for n, r in EXTRA)
        ok = got == ref and extra_ok and c == got
        notes[mark] = f"表の結果 {got}（正しい値 {ref}）、境界の例 {'一致' if extra_ok else '不一致'}、c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
