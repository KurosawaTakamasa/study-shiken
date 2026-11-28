# alg-0196：先入れ先出しの在庫の原価。空欄 a・b を入れて main を実行し，1冊ずつ払い出す素朴な計算と比べる
from pseudo import Array, report


def run(a, b):
    qty = Array([])
    price = Array([])
    st = {"head": 1}

    def buy(n, p):
        qty.append(n)
        price.append(p)

    def ship(n):
        cost = 0
        rest = n
        while rest > 0:
            head = st["head"]
            if qty[head] > rest:
                cost = cost + a(qty, price, head, rest)
                b(qty, st, rest)
                rest = 0
            else:
                cost = cost + qty[head] * price[head]
                rest = rest - qty[head]
                st["head"] = head + 1
        return cost

    total = 0
    buy(10, 50); buy(5, 60); buy(8, 70)
    total += ship(4)
    buy(6, 80)
    total += ship(15)
    buy(10, 65); buy(9, 75)
    total += ship(7)
    return total, qty[st["head"]]


def naive():
    """1冊ずつのリストで先入れ先出しをまねた計算（期待値）"""
    stock = []
    total = 0

    def buy(n, p):
        stock.extend([p] * n)

    def ship(n):
        nonlocal stock
        c = sum(stock[:n])
        stock = stock[n:]
        return c

    buy(10, 50); buy(5, 60); buy(8, 70)
    total += ship(4)
    buy(6, 80)
    total += ship(15)
    buy(10, 65); buy(9, 75)
    total += ship(7)
    # 先頭の仕入れの残り数量：同じ単価が続く個数（ここでは単価がすべて違うので一意）
    first = stock[0]
    k = 0
    while k < len(stock) and stock[k] == first:
        k += 1
    return total, k


A = {
    "qty[head] × price[head]": lambda q, p, h, r: q[h] * p[h],
    "rest × price[head]": lambda q, p, h, r: r * p[h],
}


def b_sub(q, st, r):
    q[st["head"]] = q[st["head"]] - r


def b_inc(q, st, r):
    st["head"] = st["head"] + 1


def b_set(q, st, r):
    q[st["head"]] = r


B = {
    "qty[head] ← qty[head] − rest": b_sub,
    "head ← head + 1": b_inc,
    "qty[head] ← rest": b_set,
}

OPTIONS = {
    "ア": ("qty[head] × price[head]", "qty[head] ← qty[head] − rest", (2420, 3)),
    "イ": ("rest × price[head]", "head ← head + 1", (1675, 9)),
    "ウ": ("rest × price[head]", "qty[head] ← rest", (1620, 1)),
    "エ": ("rest × price[head]", "qty[head] ← qty[head] − rest", (1600, 3)),
    "オ": ("rest × price[head]", "qty[head] ← qty[head] − rest", (1600, 6)),
    "カ": ("rest × price[head]", "qty[head] ← qty[head] − rest", (1865, 10)),
}
exp = naive()
correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        got = run(A[a], B[b])
        ok = got == exp and got == c
        notes[mark] = f"実行結果 {got}（期待 {exp}），c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
