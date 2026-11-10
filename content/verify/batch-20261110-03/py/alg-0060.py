# alg-0060 適合率と再現率：空欄 a・b に各選択肢を入れ、すべての組合せのデータで tp・fp・fn の数え方を確かめる
from itertools import product
from pseudo import Array, report

def evaluate(actual, pred, a, b):
    tp = fp = fn = 0
    for i in range(1, actual.length + 1):
        if pred[i] and actual[i]:
            tp += 1
        elif a(actual, pred, i):
            fp += 1
        elif b(actual, pred, i):
            fn += 1
    return (tp, fp, fn)

OPTIONS = {
    "ア": (lambda A, P, i: (not P[i]) and A[i], lambda A, P, i: P[i] and (not A[i])),
    "イ": (lambda A, P, i: A[i], lambda A, P, i: P[i]),
    "ウ": (lambda A, P, i: not A[i], lambda A, P, i: not P[i]),
    "エ": (lambda A, P, i: P[i] and (not A[i]), lambda A, P, i: (not P[i]) and A[i]),
}
def expected(A, P):
    tp = sum(1 for x, y in zip(A, P) if x and y)
    fp = sum(1 for x, y in zip(A, P) if y and not x)
    fn = sum(1 for x, y in zip(A, P) if x and not y)
    return (tp, fp, fn)

# 4種類の組（TP・FN・FP・TN）を含むデータと、長さ1〜4の全組合せ
cases = [([True, True, False, False], [True, False, True, False])]
for L in range(1, 5):
    for A in product([True, False], repeat=L):
        for P in product([True, False], repeat=L):
            cases.append((list(A), list(P)))

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        bad = [(A, P, evaluate(Array(A), Array(P), a, b), expected(A, P))
               for A, P in cases if evaluate(Array(A), Array(P), a, b) != expected(A, P)]
        ok = not bad
        A0, P0 = cases[0]
        notes[mark] = f"4種類を1件ずつ含む例の (tp,fp,fn)={evaluate(Array(A0), Array(P0), a, b)}（正しくは(1,1,1)）、不一致 {len(bad)} 件"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
