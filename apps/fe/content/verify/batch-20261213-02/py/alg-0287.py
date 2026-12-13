# alg-0287：親の配列で表した木の最も近い共通の祖先。空欄 a の2通りで実行し，b と c を求める。
from pseudo import Array, report
import itertools

def make(par):
    parent = Array(par)
    def depth(v):
        d = 0
        while parent[v] != 0:
            v = parent[v]; d += 1
        return d
    def lca(u, v, a):
        star = 0
        du, dv = depth(u), depth(v)
        while du > dv:
            u = parent[u]; star += 1; du -= 1
        while dv > du:
            v = parent[v]; dv -= 1
        while a(parent, u, v):
            u = parent[u]; star += 1; v = parent[v]
        return u, star
    def ancestors(v):
        s = [v]
        while parent[v] != 0:
            v = parent[v]; s.append(v)
        return s
    def true_lca(u, v):
        av = set(ancestors(v))
        for x in ancestors(u):
            if x in av: return x
    return lca, true_lca

PAR = [8, 12, 1, 10, 2, 12, 5, 6, 8, 6, 5, 0]
A = {"parent[u]≠parent[v]": lambda p, u, v: p[u] != p[v], "u≠v": lambda p, u, v: u != v}
OPTIONS = {"ア": ("parent[u]≠parent[v]", 6, 3), "イ": ("parent[u]≠parent[v]", 8, 2), "ウ": ("u≠v", 6, 3), "エ": ("u≠v", 6, 5), "オ": ("u≠v", 12, 4)}
lca, true_lca = make(PAR)
correct, notes = [], {}
for m, (a, b, c) in OPTIONS.items():
    try:
        r, star = lca(3, 4, A[a])
        allok = all(lca(u, v, A[a])[0] == true_lca(u, v) for u in range(1, 13) for v in range(1, 13))
        ok = allok and (r, star) == (b, c)
        notes[m] = f"a={a}：lca(3,4)={r} ★{star}回（真の答え {true_lca(3,4)}） 全組で正しい={allok}（記載 b={b}, c={c}）"
    except Exception as e:
        ok, notes[m] = False, f"実行時エラー：{e}"
    if ok: correct.append(m)
report(correct, notes)
