# alg-0255：世代ごとに伸びる文字列の k 文字目を再帰で求める
# 問題文で「配列 len の要素番号は0から始まる」と明記 → Array(..., base=0)
from pseudo import Array, report

LEN = Array([1, 2, 3, 5, 8, 13, 21], base=0)

def gen(n):   # 規則どおりに文字列を作る（答え合わせ用）
    s = "A"
    for _ in range(n):
        s = "".join("AB" if c == "A" else "A" for c in s)
    return s

def char_at(n, k, a, cnt):
    cnt[0] += 1
    if cnt[0] > 100:
        raise RuntimeError("呼出しが終わらない")
    if n == 0:
        return "A"
    elif n == 1:
        return "A" if k == 1 else "B"
    elif k <= LEN[n - 1]:
        return char_at(n - 1, k, a, cnt)
    else:
        nn, kk = a(n, k)
        return char_at(nn, kk, a, cnt)

A1 = lambda n, k: (n - 2, k - LEN[n - 2])
A2 = lambda n, k: (n - 1, k - LEN[n - 2])
A3 = lambda n, k: (n - 2, k - LEN[n - 1])
OPTIONS = {
    "ア": (A1, "A", 4), "イ": (A1, "B", 4), "ウ": (A2, "B", 6),
    "エ": (A3, "B", 3), "オ": (A3, "B", 4), "カ": (A3, "A", 4),
}
assert [len(gen(g)) for g in range(7)] == LEN.to_list()

correct, notes = [], {}
for mark, (a, b, c) in OPTIONS.items():
    try:
        cnt = [0]
        got = char_at(6, 18, a, cnt)
        fails = []
        for n in range(7):
            s = gen(n)
            for k in range(1, len(s) + 1):
                try:
                    r = char_at(n, k, a, [0])
                except Exception as e:
                    r = f"エラー {e}"
                if r != s[k - 1]:
                    fails.append((n, k, r))
        ok = not fails and got == b and cnt[0] == c
        notes[mark] = f"charAt(6,18)={got}・呼出し {cnt[0]} 回（記述 b={b}, c={c}）、全 n,k での不一致 {len(fails)} 件 {fails[:2]}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
