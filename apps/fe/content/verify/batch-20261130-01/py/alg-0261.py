# alg-0261：時間帯をまとめる mergeSlots。空欄 a と記述の c の組
from pseudo import Array, report

ms = me = None


def merge_slots(s, e, a):
    global ms, me
    n = s.length
    ms = Array.of_length(n)
    me = Array.of_length(n)
    k = 1
    ms[1] = s[1]
    me[1] = e[1]
    for i in range(2, n + 1):
        if s[i] <= a(e, me, i, k):
            if e[i] > me[k]:
                me[k] = e[i]
        else:
            k += 1
            ms[k] = s[i]
            me[k] = e[i]
    return k


def ref(s, e):
    """正しいまとめ方（比較用）"""
    out = []
    for x, y in sorted(zip(s, e), key=lambda t: t[0]):
        if out and x <= out[-1][1]:
            out[-1][1] = max(out[-1][1], y)
        else:
            out.append([x, y])
    return out


A_E = lambda e, me, i, k: e[i - 1]
A_ME = lambda e, me, i, k: me[k]
OPTIONS = {
    "ア": (A_E, (2, 10)),
    "イ": (A_E, (3, 12)),
    "ウ": (A_ME, (1, 11)),
    "エ": (A_ME, (2, 10)),
    "オ": (A_ME, (3, 10)),
}
CASES = [
    ([9, 10, 12, 15, 17, 18], [14, 11, 15, 16, 19, 20]),
    ([9, 11, 13], [12, 13, 14]),  # 問題文の例：9〜14 の一つ
    ([1], [2]),
    ([1, 3, 5], [2, 4, 6]),
    ([1, 1, 2], [10, 2, 3]),
]
correct, notes = [], {}
for mark, (a, c) in OPTIONS.items():
    try:
        res = []
        for s, e in CASES:
            k = merge_slots(Array(s), Array(e), a)
            res.append([[ms[j], me[j]] for j in range(1, k + 1)])
        good = all(r == ref(s, e) for r, (s, e) in zip(res, CASES))
        k0 = len(res[0])
        total0 = sum(y - x for x, y in res[0])
        ok = good and (k0, total0) == c
        notes[mark] = f"a の結果が正しいまとめ：{good}、本問の呼出し → 戻り値 {k0}・長さの合計 {total0}（選択肢の c {c}）、まとめ {res[0]}"
    except Exception as ex:
        ok, notes[mark] = False, f"実行時エラー：{ex}"
    if ok:
        correct.append(mark)
report(correct, notes)
