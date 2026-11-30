# alg-0272：最初の子・次の兄弟で表した木のファイル数の合計
from pseudo import Array, report

# 表1（k=1..8）。図1の木（1→2,3,4 / 2→5,6 / 3→7 / 5→8）と一致することも下で確認
files = Array([2, 3, 1, 4, 5, 2, 6, 3])
firstChild = Array([2, 5, 7, 0, 8, 0, 0, 0])
nextSibling = Array([0, 3, 4, 0, 6, 0, 0, 0])
TREE = {1: [2, 3, 4], 2: [5, 6], 3: [7], 4: [], 5: [8], 6: [], 7: [], 8: []}

def expected(k):
    return files[k] + sum(expected(c) for c in TREE[k])

# 表1 が図1 と一致するか
for k, ch in TREE.items():
    got = []; c = firstChild[k]
    while c != 0:
        got.append(c); c = nextSibling[c]
    assert got == ch, (k, got, ch)

def total_files(k, a, b, depth=0):
    if depth > 50:
        raise RecursionError("再帰が終わらない")
    s = files[k]
    c = a(k)
    steps = 0
    while c != 0:
        steps += 1
        if steps > 100:
            raise RuntimeError("無限ループ")
        s = s + total_files(c, a, b, depth + 1)
        c = b(c)
    return s

AN = lambda k: nextSibling[k]; AF = lambda k: firstChild[k]
BN = lambda c: nextSibling[c]; BF = lambda c: firstChild[c]
OPTIONS = {"ア": (AN, BF, 14), "イ": (AN, BN, 12), "ウ": (AF, BF, 14), "エ": (AF, BN, 10), "オ": (AF, BN, 13)}

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        got = {k: total_files(k, a, b) for k in range(1, 9)}
        exp = {k: expected(k) for k in range(1, 9)}
        ok = got == exp and got[2] == c
        notes[mark] = f"totalFiles(2)={got[2]}（期待 {exp[2]}）, 選択肢の c={c}, 全フォルダ一致={got == exp}, 結果 {got}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
