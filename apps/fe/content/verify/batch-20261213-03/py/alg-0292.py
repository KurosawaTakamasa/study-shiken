# alg-0292：最小値をすぐ返すスタック
from pseudo import Array, report

def run(cond):
    st, mn = Array.of_length(10), Array.of_length(10)
    s = {"sp": 0, "mp": 0}
    def push(x):
        s["sp"] += 1; st[s["sp"]] = x
        if s["mp"] == 0 or cond(x, mn[s["mp"]]):
            s["mp"] += 1; mn[s["mp"]] = x
    def pop():
        x = st[s["sp"]]; s["sp"] -= 1
        if x == mn[s["mp"]]:
            s["mp"] -= 1
        return x
    def getMin(): return mn[s["mp"]]
    out = []
    push(8); push(6); push(4); push(9); push(4); pop()
    out.append(getMin())
    pop(); pop()
    out.append(getMin())
    push(5); push(7); pop()
    out.append(getMin())
    return out

def true_min_check(cond):
    # 正しい最小値（中身を全部見たもの）と比べる追加の試験：同じ値を2回積んで1回取り出す
    import random
    random.seed(1)
    for _ in range(2000):
        st, mn = Array.of_length(10), Array.of_length(10)
        sp = mp = 0
        ref = []
        for _ in range(30):
            if ref and (len(ref) == 10 or random.random() < 0.45):
                x = st[sp]; sp -= 1; ref.pop()
                if x == mn[mp]: mp -= 1
            else:
                x = random.randint(1, 4)
                sp += 1; st[sp] = x; ref.append(x)
                if mp == 0 or cond(x, mn[mp]):
                    mp += 1; mn[mp] = x
            if ref:
                try:
                    if mn[mp] != min(ref): return False
                except Exception:
                    return False
    return True

CONDS = {"x<mn": lambda x, m: x < m, "x≦mn": lambda x, m: x <= m}
OPTIONS = {"ア": ("x<mn", [6, 6, 5]), "イ": ("x≦mn", [4, 6, 5]), "ウ": ("x≦mn", [4, 8, 8]), "エ": ("x≦mn", [6, 6, 5])}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    try:
        got = run(CONDS[a]); always = true_min_check(CONDS[a])
        ok = always and got == b
        notes[m] = f"a={a}：main の出力 {got}、ランダム試験で常に正しい最小値={always}、b={b}"
    except Exception as e:
        ok, notes[m] = False, f"実行時エラー：{e}"
    if ok: correct.append(m)
report(correct, notes)
