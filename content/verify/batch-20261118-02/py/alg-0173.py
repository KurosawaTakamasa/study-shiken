# alg-0173：シェーカーソートの1回目の繰返し後
from pseudo import Array, report

def shaker_first(a):
    left, right = 1, a.length
    while left < right:
        for i in range(left, right):            # left 〜 right−1
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
        right -= 1
        for i in range(right, left, -1):        # right 〜 left+1 を減らしながら
            if a[i - 1] > a[i]:
                a[i - 1], a[i] = a[i], a[i - 1]
        left += 1
        return a.to_list()                      # 1回目が終わった時点

got = shaker_first(Array([6, 2, 9, 4, 1, 7]))
print(got)
OPTIONS = {"ア": [1, 2, 6, 4, 7, 9], "イ": [2, 6, 4, 1, 7, 9], "ウ": [1, 2, 4, 6, 7, 9],
           "エ": [2, 1, 6, 4, 7, 9], "オ": [1, 6, 2, 9, 4, 7]}
correct = [m for m, e in OPTIONS.items() if e == got]
notes = {m: f"{e} と実行結果 {got} → {'一致' if e == got else '不一致'}" for m, e in OPTIONS.items()}
report(correct, notes)
