# alg-0205：sortByScore（選択ソート）を実行して、整列後の name の並びを求める
from pseudo import Array, report

def sort_by_score(name, score):
    n = score.length
    for i in range(1, n):
        m = i
        for j in range(i + 1, n + 1):
            if score[j] < score[m]:
                m = j
        s = name[i]; name[i] = name[m]; name[m] = s
        t = score[i]; score[i] = score[m]; score[m] = t
    return name, score

name, score = sort_by_score(Array(["A", "B", "C", "D", "E"]), Array([70, 80, 70, 60, 70]))
got = name.to_list()
print("name", got, "score", score.to_list())
# 境界：要素数1
print("要素数1:", sort_by_score(Array(["X"]), Array([1]))[0])
OPTIONS = {"ア": "DACEB", "イ": "DEACB", "ウ": "DECAB", "エ": "DCAEB"}
correct, notes = [], {}
for mark, opt in OPTIONS.items():
    ok = list(opt) == got
    notes[mark] = f"選択肢 {list(opt)}／実行結果 {got}" + ("（一致）" if ok else "（不一致）")
    if ok: correct.append(mark)
report(correct, notes)
