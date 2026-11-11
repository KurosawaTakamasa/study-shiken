# alg-0129：勝ち抜き戦で2人が対戦する試合の番号（meet）
from pseudo import Array, div, report

def meet(p, q, cond):
    x = p + 7
    y = q + 7
    steps = 0
    while x != y:
        steps += 1
        if steps > 100:
            raise RuntimeError("終わらない")
        if cond(x, y):
            x = div(x, 2)
        else:
            y = div(y, 2)
    return x

# 期待値：選手 p,q の位置から親をたどった最小共通祖先（定義どおりに別に計算）
def expected(p, q):
    anc = set()
    x = p + 7
    while x >= 1:
        anc.add(x); x = div(x, 2)
    y = q + 7
    while y not in anc:
        y = div(y, 2)
    return y

A = {"x > y": lambda x, y: x > y, "x < y": lambda x, y: x < y}
OPTIONS = {"ア": ("x > y", 4), "イ": ("x > y", 2), "ウ": ("x > y", 5), "エ": ("x < y", 2), "オ": ("x < y", 1)}

correct, notes = [], {}
pairs = [(p, q) for p in range(1, 9) for q in range(1, 9) if p != q]
for mark, (a, b) in OPTIONS.items():
    try:
        ok_all = all(meet(p, q, A[a]) == expected(p, q) for p, q in pairs)
        r = meet(2, 4, A[a])
        ok = ok_all and r == b
        notes[mark] = f"a={a}: 全56組で正しい={ok_all}, meet(2,4)={r}, b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"a={a}: 実行時エラー {e}"
    if ok:
        correct.append(mark)
print("meet(1,2) x>y:", meet(1, 2, A["x > y"]), " meet(1,8):", meet(1, 8, A["x > y"]))
report(correct, notes)
