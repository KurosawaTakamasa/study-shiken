# alg-0093：和が target の組の探索。findPair を実行し，出力と cnt を各選択肢と比べる。
from pseudo import Array, report

def findPair(data, target):
    cnt = 0
    n = data.length
    for i in range(1, n):
        for j in range(i + 1, n + 1):
            cnt += 1
            if data[i] + data[j] == target:
                return f"{i},{j}", cnt
    return None, cnt

out, cnt = findPair(Array([3, 8, 1, 6, 4]), 9)
assert findPair(Array([5]), 5) == (None, 0)          # 要素数1
assert findPair(Array([1, 2]), 4) == (None, 1)
OPTIONS = {"ア": ("1,4", 3), "イ": ("1,4", 4), "ウ": ("2,3", 3), "エ": ("2,3", 5)}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    ok = (a, b) == (out, cnt)
    notes[m] = f"実行結果 出力 \"{out}\"，cnt={cnt}。a {'一致' if a == out else '不一致'}，b {'一致' if b == cnt else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
