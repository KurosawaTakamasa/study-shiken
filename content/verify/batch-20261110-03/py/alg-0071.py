# alg-0071 n ∧ (n−1) の繰返し：f(88) の値と、f が何を返すかを 1〜1024 で確かめる
from pseudo import report

def f(n):
    cnt = 0
    while n != 0:
        n = n & (n - 1)
        cnt += 1
    return cnt

assert (12 & 10) == 8   # 問題文の ∧ の例
props = {
    "1 の個数": lambda n: bin(n).count("1"),
    "最も上位にある 1 の位置": lambda n: n.bit_length(),
    "0 の個数": lambda n: bin(n)[2:].count("0"),
    "桁数": lambda n: n.bit_length(),
}
OPTIONS = {"ア": (3, "1 の個数"), "イ": (3, "最も上位にある 1 の位置"), "ウ": (4, "0 の個数"), "エ": (7, "桁数")}
v88 = f(88)
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [n for n in range(1, 1025) if f(n) != props[b](n)]
    ok = a == v88 and not bad
    notes[mark] = f"f(88)={v88}（選択肢のa {a}）、b「{b}」と一致しない n {len(bad)} 件 例：{bad[:3]}"
    if ok:
        correct.append(mark)
report(correct, notes)
