# alg-0239：1,3,4個取りの石取りゲーム
from functools import lru_cache
from pseudo import Array, report

moves = Array([1, 3, 4])

def make_win(use_not):
    @lru_cache(None)
    def win(n):
        for k in range(1, moves.length + 1):
            if moves[k] <= n:
                r = win(n - moves[k])
                if (not r) if use_not else r:
                    return True
        return False
    return win

def ref(n):  # 素朴なゲーム木の定義（相手が負ける手が一つでもあれば勝ち）
    if n == 0: return False
    return any(not ref(n - m) for m in (1, 3, 4) if m <= n)

OPTIONS = {
    "ア": (False, list(range(1, 11))), "イ": (False, []),
    "ウ": (True, [2, 4, 5, 6, 7, 9]), "エ": (True, [2, 7, 9]), "オ": (True, [1, 3, 8, 10]),
}
correct, notes = [], {}
for mark, (un, bset) in OPTIONS.items():
    w = make_win(un)
    falses = [n for n in range(1, 11) if not w(n)]
    agree = all(w(n) == ref(n) for n in range(0, 15))
    ok = agree and falses == bset
    notes[mark] = f"false になる n {falses}（記述b={bset}），定義どおり={agree}"
    if ok: correct.append(mark)
report(correct, notes)
