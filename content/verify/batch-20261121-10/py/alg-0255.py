# alg-0255：伸びていく文字列の k 文字目（再帰）
from pseudo import Array, report

LEN = Array([1, 2, 3, 5, 8, 13, 21], base=0)   # 問題文：配列 len の要素番号は 0 から始まる

def make(n):
    s = "A"
    for _ in range(n):
        s = "".join("AB" if ch == "A" else "A" for ch in s)
    return s

def char_at(n, k, a, cnt):
    cnt[0] += 1
    if cnt[0] > 100:
        raise RuntimeError("無限再帰")
    if n == 0:
        return "A"
    elif n == 1:
        return "A" if k == 1 else "B"
    elif k <= LEN[n - 1]:
        return char_at(n - 1, k, a, cnt)
    else:
        nn, kk = a(n, k)
        return char_at(nn, kk, a, cnt)

OPTIONS = {
    "ア": (lambda n, k: (n - 2, k - LEN[n - 2]), "A", 4),
    "イ": (lambda n, k: (n - 1, k - LEN[n - 2]), "B", 6),
    "ウ": (lambda n, k: (n - 2, k - LEN[n - 1]), "B", 4),
    "エ": (lambda n, k: (n - 2, k - LEN[n - 1]), "A", 4),
    "オ": (lambda n, k: (n - 2, k - LEN[n - 1]), "B", 3),
    "カ": (lambda n, k: (n - 2, k - LEN[n - 2]), "B", 4),
}
# 前提の確認：len と問題文の世代の文字列
assert [len(make(g)) for g in range(7)] == LEN.to_list()
assert make(4) == "ABAABABA" and make(4) == make(3) + make(2)

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        allok = True
        for n in range(7):
            full = make(n)
            for k in range(1, len(full) + 1):
                try:
                    if char_at(n, k, a, [0]) != full[k - 1]:
                        allok = False
                except Exception:
                    allok = False
        cnt = [0]
        r = char_at(6, 18, a, cnt)
        ok = allok and (r, cnt[0]) == (b, c)
        notes[mark] = f"全 n,k で正しい: {allok}／charAt(6,18)={r}，呼出し {cnt[0]} 回（正しい文字 {make(6)[17]}）／記述 b={b}, c={c}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
