# alg-0120 isBefore の空欄 a に各選択肢を入れて makeOrder を実行し、order が b と一致し、図1の規則どおりかを確かめる。
from pseudo import Array, report

def run(a_fn, score, time, n):
    order = Array(list(range(1, n + 1)))
    def isBefore(x, y):
        if score[x] != score[y]:
            return score[x] > score[y]
        return a_fn(time, x, y)
    for i in range(2, order.length + 1):
        key = order[i]
        j = i - 1
        while j >= 1:
            if not isBefore(key, order[j]):
                break
            order[j + 1] = order[j]
            j -= 1
        order[j + 1] = key
    return order.to_list()

def rule_order(score, time, n):
    # 図1の規則：得点の高い順、同点は時間の短い順、さらに同じなら記録番号の小さい順
    return sorted(range(1, n + 1), key=lambda r: (-score[r], time[r], r))

score = Array([80, 95, 80, 70, 95, 80])
time = Array([12, 15, 9, 8, 15, 12])
expected = rule_order(score, time, 6)
print("規則どおりの順:", expected)

# 境界：全部同じ得点・時間（記録番号の順のまま残るべき）、要素数1
score2 = Array([50, 50, 50]); time2 = Array([5, 5, 5])

A = {
    "lt": lambda t, x, y: t[x] < t[y],
    "le": lambda t, x, y: t[x] <= t[y],
    "gt": lambda t, x, y: t[x] > t[y],
}
OPTIONS = {
    "ア": ("lt", [4, 1, 3, 6, 2, 5]),
    "イ": ("le", [2, 5, 3, 1, 6, 4]),
    "ウ": ("le", [5, 2, 3, 6, 1, 4]),
    "エ": ("lt", [2, 5, 3, 1, 6, 4]),
    "オ": ("gt", [2, 5, 1, 6, 3, 4]),
}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    got = run(A[a], score, time, 6)
    got2 = run(A[a], score2, time2, 3)
    got1 = run(A[a], Array([1]), Array([1]), 1)
    rule_ok = got == expected and got2 == [1, 2, 3] and got1 == [1]
    ok = rule_ok and got == b
    notes[m] = f"a={a}: order={got}（規則どおり={got == expected}）, 同値3件={got2}, b一致={got == b}"
    if ok:
        correct.append(m)
report(correct, notes)
