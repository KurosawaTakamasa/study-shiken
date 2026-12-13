# alg-0309：3回の逆順による回転。空欄 a・b に各選択肢を入れ，例と全ての n(2..9)・k(1..n-1) で確かめる。
from pseudo import Array, report

def reverse(data, frm, to):
    i, j = frm, to
    while i < j:
        data[i], data[j] = data[j], data[i]
        i += 1
        j -= 1

def rotate(data, k, a, b):
    n = data.length
    reverse(data, 1, a(n, k))
    reverse(data, b(n, k), n)
    reverse(data, 1, n)

OPTIONS = {
    "ア": (lambda n, k: k, lambda n, k: k + 1),
    "イ": (lambda n, k: k, lambda n, k: n - k + 1),
    "ウ": (lambda n, k: n - k, lambda n, k: n - k),
    "エ": (lambda n, k: n - k, lambda n, k: k + 1),
    "オ": (lambda n, k: n - k, lambda n, k: n - k + 1),
    "カ": (lambda n, k: n - k + 1, lambda n, k: n - k + 2),
}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    try:
        d = Array([1, 2, 3, 4, 5, 6, 7]); rotate(d, 3, a, b)
        ex = d.to_list()
        bad = []
        for n in range(2, 10):
            for k in range(1, n):
                src = list(range(1, n + 1))
                d = Array(src); rotate(d, k, a, b)
                if d.to_list() != src[n - k:] + src[:n - k]:
                    bad.append((n, k, d.to_list()))
        ok = ex == [5, 6, 7, 1, 2, 3, 4] and not bad
        notes[m] = f"例の結果 {ex}；" + ("全ての n,k で正しい" if not bad else f"誤る組 {len(bad)} 個（最初 {bad[0]}）")
    except Exception as e:
        ok, notes[m] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(m)
report(correct, notes)
