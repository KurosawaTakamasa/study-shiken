# alg-0196：先入先出の在庫の原価。空欄 a・b に各選択肢を入れて main を実行し，
# (1) 仕様（1冊ずつ先に仕入れた順に払い出すモデル）と原価・残りの在庫が一致するか，(2) 出力が c と一致するかを調べる。
from pseudo import Array, report

def simulate(a, b):
    g = {"qty": Array([]), "price": Array([]), "head": 1}
    def buy(n, p):
        g["qty"].append(n); g["price"].append(p)
    def ship(n):
        cost, rest = 0, n
        while rest > 0:
            qty, price = g["qty"], g["price"]
            h = g["head"]
            if qty[h] > rest:
                cost = cost + a(qty, price, h, rest)
                b(g, rest)
                rest = 0
            else:
                cost = cost + qty[h] * price[h]
                rest = rest - qty[h]
                g["head"] = h + 1
        return cost
    model = []                       # 仕様のモデル：1冊ずつ単価を並べたキュー
    def mbuy(n, p): model.extend([p] * n)
    def mship(n):
        s = sum(model[:n]); del model[:n]; return s
    total, spec_ok = 0, True
    plan = [("b", 10, 50), ("b", 5, 60), ("b", 8, 70), ("s", 4), ("b", 6, 80), ("s", 15),
            ("b", 10, 65), ("b", 9, 75), ("s", 7)]
    for op in plan:
        if op[0] == "b":
            buy(op[1], op[2]); mbuy(op[1], op[2])
        else:
            c1, c2 = ship(op[1]), mship(op[1])
            total += c1
            if c1 != c2:
                spec_ok = False
        rem = []                     # head 以降の残りの在庫がモデルと一致するか
        for i in range(g["head"], g["qty"].length + 1):
            rem.extend([g["price"][i]] * g["qty"][i])
        if rem != model:
            spec_ok = False
    return spec_ok, (total, g["qty"][g["head"]])

def b_sub(g, rest): g["qty"][g["head"]] = g["qty"][g["head"]] - rest
def b_inc(g, rest): g["head"] = g["head"] + 1
def b_set(g, rest): g["qty"][g["head"]] = rest

A1 = lambda qty, price, h, rest: qty[h] * price[h]
A2 = lambda qty, price, h, rest: rest * price[h]
OPTIONS = {
    "ア": (A1, b_sub, (2420, 3)),
    "イ": (A2, b_inc, (1675, 9)),
    "ウ": (A2, b_set, (1620, 1)),
    "エ": (A2, b_sub, (1600, 3)),
    "オ": (A2, b_sub, (1600, 6)),
    "カ": (A2, b_sub, (1865, 10)),
}
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    try:
        spec_ok, out = simulate(a, b)
        ok = spec_ok and out == c
        notes[m] = f"仕様どおり={spec_ok}, 出力 (total, qty[head])={out}, c={c}"
    except Exception as e:
        ok, notes[m] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(m)
report(correct, notes)
