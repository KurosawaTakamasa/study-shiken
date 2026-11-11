# alg-0132：最大ヒープからの取出し removeTop を2回
from pseudo import Array, report
import itertools, random

def removeTop(heap, cond):
    top = heap[1]
    n = heap.length
    heap[1] = heap[n]
    heap.remove_last()
    n = n - 1
    i = 1
    while 2 * i <= n:
        c = 2 * i
        if (c + 1 <= n) and cond(heap, c):
            c = c + 1
        if heap[i] >= heap[c]:
            break
        heap[i], heap[c] = heap[c], heap[i]
        i = c
    return top

def is_heap(h):
    L = h.to_list(); n = len(L)
    return all(L[k-1] >= L[2*k-1] for k in range(1, n+1) if 2*k <= n) and all(L[k-1] >= L[2*k] for k in range(1, n+1) if 2*k+1 <= n)

A = {"gt": lambda h, c: h[c + 1] > h[c], "lt": lambda h, c: h[c + 1] < h[c]}
OPTIONS = {
    "ア": ("gt", [75, 70, 60, 50, 30, 25, 20, 10]),
    "イ": ("gt", [75, 70, 25, 30, 60, 50, 20, 10]),
    "ウ": ("gt", [75, 70, 50, 30, 60, 25, 20, 10]),
    "エ": ("lt", [50, 30, 80, 25, 60, 75, 20, 10]),
    "オ": ("lt", [75, 70, 50, 30, 60, 25, 20, 10]),
}
random.seed(1)
def random_heaps():
    for _ in range(300):
        n = random.randint(2, 12)
        xs = sorted(random.sample(range(100), n), reverse=True)  # 降順はヒープ
        # ランダムなヒープ：ランダムに挿入して作る
        h = []
        for v in random.sample(range(100), n):
            h.append(v); k = len(h)
            while k > 1 and h[k//2-1] < h[k-1]:
                h[k//2-1], h[k-1] = h[k-1], h[k//2-1]; k //= 2
        yield h

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        h = Array([90, 70, 80, 30, 60, 75, 20, 10, 25, 50])
        t1 = removeTop(h, A[a]); t2 = removeTop(h, A[a])
        got = h.to_list()
        gen_ok = True
        for hh in random_heaps():
            H = Array(hh); mx = max(hh)
            t = removeTop(H, A[a])
            if t != mx or not is_heap(H):
                gen_ok = False; break
        ok = got == b and gen_ok and is_heap(h)
        notes[mark] = f"a={a}: 取り出した値 {t1},{t2}, 2回後 heap={got}, ヒープ性={is_heap(h)}, 乱数ヒープで常に正しい={gen_ok}, b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー {e}"
    if ok:
        correct.append(mark)
report(correct, notes)
