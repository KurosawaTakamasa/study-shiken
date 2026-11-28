# alg-0219：一つの配列を両端から使う二つのスタック。空欄 a（満杯の判定）と b（topB の更新）を
# 当てはめて main を実行し、buf の内容と fail の値が解答群の c・d と一致する行を選ぶ。
from pseudo import Array, report

def run(cond_a, upd_b, ops, n=6):
    st = {"buf": Array([0] * n), "topA": 0, "topB": n + 1, "fail": 0}
    def isFull():
        return cond_a(st["topA"], st["topB"])
    def pushA(x):
        if isFull(): st["fail"] += 1
        else:
            st["topA"] += 1; st["buf"][st["topA"]] = x
    def pushB(x):
        if isFull(): st["fail"] += 1
        else:
            st["topB"] = upd_b(st["topB"]); st["buf"][st["topB"]] = x
    def popA():
        x = st["buf"][st["topA"]]; st["topA"] -= 1; return x
    def popB():
        x = st["buf"][st["topB"]]; st["topB"] += 1; return x
    fn = {"pushA": pushA, "pushB": pushB, "popA": popA, "popB": popB}
    for op in ops:
        name, *args = op
        fn[name](*args)
    return st["buf"].to_list(), st["fail"]

MAIN = [("pushA", 1), ("pushA", 2), ("pushB", 9), ("pushA", 3), ("pushA", 4), ("pushB", 8),
        ("pushB", 7), ("popA",), ("pushB", 7), ("pushA", 5), ("popB",), ("pushA", 5), ("pushA", 6)]
# 境界：n=2 で A と B に1つずつ積むと満杯。3つ目は失敗するはず。空から n 個ちょうど積めるかも確かめる
BOUND1 = [("pushA", 1), ("pushB", 2), ("pushA", 3)]          # 期待 buf [1,2] fail 1
BOUND2 = [("pushA", 1), ("pushA", 2), ("pushB", 3)]          # 期待 buf [1,2] fail 1

A1 = lambda ta, tb: ta + 1 == tb
A2 = lambda ta, tb: ta + 2 == tb
A3 = lambda ta, tb: ta == tb
PLUS = lambda tb: tb + 1
MINUS = lambda tb: tb - 1
OPTIONS = {
    "ア": (A1, PLUS, [1, 2, 3, 5, 8, 9], 3),
    "イ": (A1, MINUS, [1, 2, 5, 7, 8, 9], 4),
    "ウ": (A1, MINUS, [1, 2, 3, 5, 8, 9], 3),
    "エ": (A2, MINUS, [1, 2, 3, 5, 7, 9], 4),
    "オ": (A3, MINUS, [1, 2, 7, 5, 8, 9], 2),
}
correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    try:
        got = run(a, b, MAIN)
        b1 = run(a, b, BOUND1, n=2); b2 = run(a, b, BOUND2, n=2)
        bound_ok = b1 == ([1, 2], 1) and b2 == ([1, 2], 1)
        ok = got == (c, d) and bound_ok
        notes[mark] = f"main 後 buf={got[0]} fail={got[1]}（選択肢 c={c} d={d}）／n=2 の境界 {b1} {b2}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
