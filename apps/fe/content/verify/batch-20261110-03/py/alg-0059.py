# alg-0059 移動平均：空欄 a に各選択肢を入れて実行し、b（2番目の要素）も確かめる
from pseudo import Array, report

def moving_avg(data, k, a):
    result = Array()
    for i in range(1, a(data.length, k) + 1):
        s = 0
        for j in range(0, k):
            s = s + data[i + j]
        result.append(s / k)
    return result

OPTIONS = {
    "ア": (lambda n, k: n, 6.0),
    "イ": (lambda n, k: n - k, 6.0),
    "ウ": (lambda n, k: n - k + 1, 5.0),
    "エ": (lambda n, k: n - k + 1, 6.0),
}
def expected(xs, k):
    return [sum(xs[i:i + k]) / k for i in range(len(xs) - k + 1)]
CASES = [([2, 4, 9, 5, 1, 6], 3), ([5], 1), ([1, 2, 3], 3), ([1, 2, 3, 4], 1), ([7, 7, 7, 7], 2)]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [moving_avg(Array(x), k, a).to_list() for x, k in CASES]
        ok_a = got == [expected(x, k) for x, k in CASES]
        second = got[0][1]
        ok = ok_a and second == b
        notes[mark] = f"空欄a {'正しい' if ok_a else '誤り'} 結果 {got}；例の2番目 {second}、選択肢のb {b}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
