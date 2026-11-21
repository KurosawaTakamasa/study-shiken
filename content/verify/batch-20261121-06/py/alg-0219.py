# alg-0219：両端から伸びる二つのスタック。空欄 a・b を入れて main を実行し，buf と fail を比べる。
from pseudo import Array, report

def run(a, b):
    st = {"n": 6, "buf": Array([0] * 6), "topA": 0, "topB": 7, "fail": 0}
    def isFull(): return a(st["topA"], st["topB"])
    def pushA(x):
        if isFull(): st["fail"] += 1
        else:
            st["topA"] += 1; st["buf"][st["topA"]] = x
    def pushB(x):
        if isFull(): st["fail"] += 1
        else:
            st["topB"] = b(st["topB"]); st["buf"][st["topB"]] = x
    def popA():
        x = st["buf"][st["topA"]]; st["topA"] -= 1; return x
    def popB():
        x = st["buf"][st["topB"]]; st["topB"] += 1; return x
    pushA(1); pushA(2); pushB(9); pushA(3); pushA(4); pushB(8); pushB(7)
    popA(); pushB(7); pushA(5); popB(); pushA(5); pushA(6)
    return st["buf"].to_list(), st["fail"]

# 問題文どおりの満杯の判定（積まれた個数の合計 topA + (n + 1 − topB) が n に達したとき）で動かした結果を基準にする
SPEC_FULL = lambda ta, tb: ta + (6 + 1 - tb) == 6
REF = run(SPEC_FULL, lambda tb: tb - 1)
print("問題文どおりの結果", REF)

A1 = lambda ta, tb: ta + 1 == tb
A2 = lambda ta, tb: ta + 2 == tb
A0 = lambda ta, tb: ta == tb
INC = lambda tb: tb + 1; DEC = lambda tb: tb - 1
OPTIONS = {
    "ア": (A1, INC, [1, 2, 3, 5, 8, 9], 3),
    "イ": (A1, DEC, [1, 2, 5, 7, 8, 9], 4),
    "ウ": (A1, DEC, [1, 2, 3, 5, 8, 9], 3),
    "エ": (A2, DEC, [1, 2, 3, 5, 7, 9], 4),
    "オ": (A0, DEC, [1, 2, 7, 5, 8, 9], 2),
}
correct, notes = [], {}
for mark, (a, b, c, d) in OPTIONS.items():
    try:
        buf, fail = run(a, b)
        # isFull の式が，到達しうる全ての状態（topA=0..6, topB=topA+1..7）で問題文の満杯の定義と一致するか
        same_full = all(a(ta, tb) == SPEC_FULL(ta, tb) for ta in range(0, 7) for tb in range(ta + 1, 8))
        ok = buf == c and fail == d and (buf, fail) == REF and same_full
        notes[mark] = f"実行結果 buf={buf} fail={fail}（選択肢 c={c} d={d}），問題文どおりの結果 {REF}，isFull が満杯の定義と一致：{same_full}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
