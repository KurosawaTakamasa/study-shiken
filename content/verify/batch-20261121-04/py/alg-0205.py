# alg-0205：選択ソート（安定でない）。
from pseudo import Array, report

name = Array(["A", "B", "C", "D", "E"])
score = Array([70, 80, 70, 60, 70])

def sort_by_score():
    n = score.length
    for i in range(1, n):
        m = i
        for j in range(i + 1, n + 1):
            if score[j] < score[m]:
                m = j
        s = name[i]; name[i] = name[m]; name[m] = s
        t = score[i]; score[i] = score[m]; score[m] = t

sort_by_score()
res = "，".join(name.to_list())
print(res, score.to_list())
OPTIONS = {"ア": "D，C，A，E，B", "イ": "D，A，C，E，B", "ウ": "D，E，A，C，B", "エ": "D，E，C，A，B"}
correct, notes = [], {}
for mk, v in OPTIONS.items():
    ok = v == res
    notes[mk] = f"選択肢 {v} / 実行結果 {res}（イは安定な整列の結果）"
    if ok:
        correct.append(mk)
report(correct, notes)
