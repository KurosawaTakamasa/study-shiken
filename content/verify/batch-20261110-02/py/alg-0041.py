# alg-0041：エラトステネスのふるい。空欄 a（j の初期値）と b（j の更新）
from pseudo import Array, report

def primes(n, a, b):
    isP = Array.of_length(n, True)
    result = Array([])
    isP[1] = False
    for i in range(2, n + 1):
        if isP[i] is True:
            j = a(i)
            while j <= n:
                isP[j] = False
                j = b(j, i)
    for i in range(1, n + 1):
        if isP[i] is True:
            result.append(i)
    return result.to_list()

def ref(n):
    return [k for k in range(2, n + 1) if all(k % d for d in range(2, k))]

OPTIONS = {
    "ア": (lambda i: i, lambda j, i: j + i),
    "イ": (lambda i: i + 1, lambda j, i: j + i),
    "ウ": (lambda i: i * i, lambda j, i: j + 1),
    "エ": (lambda i: i * i, lambda j, i: j + i),
    "オ": (lambda i: i * i, lambda j, i: j * i),
}
NS = [2, 3, 4, 10, 30, 50, 100]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = {n: primes(n, a, b) for n in NS if primes(n, a, b) != ref(n)}
    notes[mark] = "全 n で正しい" if not bad else f"誤り：n=30 → {primes(30, a, b)}"
    if not bad:
        correct.append(mark)
report(correct, notes)
