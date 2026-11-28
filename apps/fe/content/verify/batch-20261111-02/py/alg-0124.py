# alg-0124 基数ソート。radixPass(1) 直後の data と、呼出し順を入れ替えたときの最終の data を実行で求める。
from pseudo import Array, div, mod, report

def radixPass(data, d):
    bucket = Array([Array([]) for _ in range(10)])   # 要素数0の配列が10個
    for i in range(1, data.length + 1):
        k = mod(div(data[i], d), 10) + 1
        bucket[k].append(data[i])
    p = 1
    for k in range(1, 11):
        for m in range(1, bucket[k].length + 1):
            data[p] = bucket[k][m]
            p += 1

EX = [42, 17, 85, 31, 47, 12, 80, 35]
d = Array(EX); radixPass(d, 1); a_got = d.to_list()
radixPass(d, 10); normal = d.to_list()
e = Array(EX); radixPass(e, 10); radixPass(e, 1); b_got = e.to_list()
print("a:", a_got, "通常の最終:", normal, "入替え後の最終:", b_got)
assert normal == sorted(EX)
# 境界：0 と 99、1要素
f = Array([99, 0, 9, 90]); radixPass(f, 1); radixPass(f, 10); assert f.to_list() == [0, 9, 90, 99]

OPTIONS = {
    "ア": ([80, 31, 42, 12, 85, 35, 17, 47], [12, 17, 31, 35, 42, 47, 80, 85]),
    "イ": ([80, 31, 42, 12, 85, 35, 17, 47], [17, 12, 31, 35, 42, 47, 85, 80]),
    "ウ": ([80, 31, 42, 12, 85, 35, 17, 47], [80, 31, 12, 42, 35, 85, 17, 47]),
    "エ": ([80, 31, 12, 42, 35, 85, 47, 17], [80, 31, 12, 42, 35, 85, 17, 47]),
    "オ": ([80, 31, 12, 42, 35, 85, 47, 17], [12, 17, 31, 35, 42, 47, 80, 85]),
}
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    notes[m] = f"a一致={a == a_got}, b一致={b == b_got}（実行：a={a_got}, b={b_got}）"
    if a == a_got and b == b_got:
        correct.append(m)
report(correct, notes)
