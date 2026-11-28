"""
alg-0017：素数の判定
  関数 isPrime(n)（n ≧ 2）が、n が素数なら true、素数でなければ false を返すように、
  while の条件 a と、return する値 b の組合せを選ぶ問題。

確かめ方：
  空欄 a・b に各選択肢を入れた isPrime を作り、n = 2〜200 のすべてで、
  素朴な方法（2〜n−1 で割り切れるかを全部調べる）で求めた正しい答えと比べる。
  とくに 4, 9, 25, 49 のような「素数の2乗」と、2, 3 のような小さい素数が境界になる。
"""
from pseudo import mod, report


def make_is_prime(cond_a, b):
    """空欄 a（i と n を受け取る条件）と b（true/false）を当てはめた isPrime を返す"""
    def is_prime(n):
        i = 2                                 # 整数型: i ← 2
        while cond_a(i, n):                   # while (a)
            if mod(n, i) == 0:                #   if (n mod i が 0 と等しい)
                return b                      #     return b
            i = i + 1                         #   i ← i + 1
        return not b                          # return not b
    return is_prime


def truth(n):
    """正しい答え（2 から n−1 までで割り切れなければ素数）"""
    return all(n % k != 0 for k in range(2, n))


OPTIONS = {
    "ア": (lambda i, n: i * i < n, False),
    "イ": (lambda i, n: i * i <= n, True),
    "ウ": (lambda i, n: i * i <= n, False),
    "エ": (lambda i, n: i <= n, False),
}
NS = list(range(2, 201))
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    f = make_is_prime(a, b)
    wrong = [n for n in NS if f(n) != truth(n)]
    if not wrong:
        correct.append(mark)
        notes[mark] = "n = 2〜200 のすべてで正しい答えと一致"
    else:
        sample = ", ".join(f"isPrime({n}) = {str(f(n)).lower()}" for n in wrong[:5])
        notes[mark] = f"不一致 {len(wrong)} 件。例：{sample}"
    print(mark, notes[mark])
report(correct, notes)
