# alg-0173：シェーカーソートの while 1回目の後の配列
from pseudo import Array, report

def shaker(a, max_rounds=None):
    left, right = 1, a.length
    rounds = 0
    while left < right:
        for i in range(left, right):            # left から right−1 まで
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
        right -= 1
        for i in range(right, left, -1):        # right から left+1 まで減らす
            if a[i - 1] > a[i]:
                a[i - 1], a[i] = a[i], a[i - 1]
        left += 1
        rounds += 1
        if max_rounds and rounds == max_rounds:
            break
    return a

got = shaker(Array([6, 2, 9, 4, 1, 7]), max_rounds=1).to_list()
print("1回目の後：", got)
print("最後まで：", shaker(Array([6, 2, 9, 4, 1, 7])).to_list())
OPTIONS = {"ア": [2, 6, 4, 1, 7, 9], "イ": [1, 2, 6, 4, 7, 9], "ウ": [1, 2, 4, 6, 7, 9],
           "エ": [2, 1, 6, 4, 7, 9], "オ": [1, 6, 2, 9, 4, 7]}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"選択肢 {exp}／実行結果 {got}" + ("" if ok else "（不一致）")
    if ok:
        correct.append(mark)
# アは前向きの走査だけを終えた時点の内容（後ろ向きの走査を忘れた誤り）であることも実行で確かめる
fwd = Array([6, 2, 9, 4, 1, 7])
for i in range(1, 6):
    if fwd[i] > fwd[i + 1]:
        fwd[i], fwd[i + 1] = fwd[i + 1], fwd[i]
notes["ア"] += f"（前向きの走査だけの結果 {fwd.to_list()} と同じ）"
print(notes)
report(correct, notes)
