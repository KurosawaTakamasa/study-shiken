# alg-0135：ワーシャルのアルゴリズム closure と true の個数
from pseudo import Array2D, report

EDGES = [(1, 2), (2, 3), (3, 1), (4, 3), (4, 5), (5, 4)]  # 表1（図1の矢印とも一致を確認）
n = 5

def build():
    r = Array2D.of_size(n, n, False)
    for i, j in EDGES:
        r[i, j] = True
    return r

def closure(r, cond):
    nn = r.rows
    for k in range(1, nn + 1):
        for i in range(1, nn + 1):
            for j in range(1, nn + 1):
                if cond(r, i, j, k):
                    r[i, j] = True

def reach_ref():  # 定義どおり（1本以上たどって行ける）を探索で求める
    adj = {i: [j for a, j in EDGES if a == i] for i in range(1, n + 1)}
    res = set()
    for s in range(1, n + 1):
        stack = list(adj[s]); seen = set()
        while stack:
            v = stack.pop()
            if v in seen: continue
            seen.add(v); stack.extend(adj[v])
        for t in seen: res.add((s, t))
    return res

A = {"and": lambda r, i, j, k: r[i, k] and r[k, j], "or": lambda r, i, j, k: r[i, k] or r[k, j]}
OPTIONS = {"ア": ("and", 14), "イ": ("and", 19), "ウ": ("and", 13), "エ": ("or", 25), "オ": ("or", 19)}
ref = reach_ref()
print("定義どおりの true の個数:", len(ref), sorted(ref))
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        r = build(); closure(r, A[a])
        got = {(i, j) for i in range(1, n + 1) for j in range(1, n + 1) if r[i, j]}
        ok = got == ref and len(got) == b
        notes[mark] = f"a={a}: true の個数 {len(got)}, 定義と一致={got == ref}, b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー {e}"
    if ok:
        correct.append(mark)
report(correct, notes)
