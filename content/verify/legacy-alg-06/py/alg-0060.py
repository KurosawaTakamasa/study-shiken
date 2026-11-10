"""
alg-0060：適合率と再現率（空欄 a・b の組合せ）

■ 問題の要約
  actual（実際に迷惑メールか）と pred（AIが迷惑メールと判定したか）から，
  表のとおり tp（pred も actual も true），fp（pred が true・actual が false），
  fn（pred が false・actual が true）を数え，適合率 tp/(tp+fp) と再現率 tp/(tp+fn) を出力する。
  elseif の条件 a・b を選ぶ。
■ 確かめ方
  各選択肢を当てはめて実行し，表の定義どおりに数えた正しい tp・fp・fn と，出力（適合率・再現率）を比べる。
  注意：fp と fn が同じ数になる入力だけだと，fp と fn を「取り違えた」選択肢でも
  出力が同じになり，正しく見えてしまう。そこで fp ≠ fn の入力と，
  TN（両方 false，表で「数えない」）を含む入力の両方でためす。
  問題文の前提どおり，どの入力も tp，fp，fn が 0 にならないようにしてある。
"""
from pseudo import Array, report


def evaluate(actual, pred, a, b):
    tp = 0                                        # 整数型: tp ← 0
    fp = 0                                        # 整数型: fp ← 0
    fn = 0                                        # 整数型: fn ← 0
    for i in range(1, actual.length + 1):         # for (i を 1 から actualの要素数 まで 1 ずつ増やす)
        if pred[i] and actual[i]:                 #   if (pred[i] and actual[i])
            tp = tp + 1                           #     tp ← tp + 1
        elif a(actual, pred, i):                  #   elseif ({{a}})
            fp = fp + 1                           #     fp ← fp + 1
        elif b(actual, pred, i):                  #   elseif ({{b}})
            fn = fn + 1                           #     fn ← fn + 1
    # tp ÷ (tp + fp) と tp ÷ (tp + fn) をこの順に出力する（実数として計算する）
    return (tp, fp, fn), (tp / (tp + fp), tp / (tp + fn))


def expected(actual, pred):
    """表「判定結果の分類」の定義どおりに数える（TN は数えない）"""
    tp = sum(1 for x, y in zip(actual, pred) if x and y)            # 実際：迷惑・判定：迷惑
    fp = sum(1 for x, y in zip(actual, pred) if (not x) and y)      # 実際：迷惑でない・判定：迷惑
    fn = sum(1 for x, y in zip(actual, pred) if x and not y)        # 実際：迷惑・判定：迷惑でない
    return (tp, fp, fn), (tp / (tp + fp), tp / (tp + fn))


OPTIONS = {
    "ア": (lambda A, P, i: (not P[i]) and A[i], lambda A, P, i: P[i] and (not A[i])),
    "イ": (lambda A, P, i: A[i],                lambda A, P, i: P[i]),
    "ウ": (lambda A, P, i: not A[i],            lambda A, P, i: not P[i]),
    "エ": (lambda A, P, i: P[i] and (not A[i]), lambda A, P, i: (not P[i]) and A[i]),
}
T, F = True, False
CASES = [
    # (actual, pred)                                 コメントは正しい個数
    ([T, T, F, F, T, F], [T, F, T, F, T, F]),        # TP2, FN1, FP1, TN2（fp = fn）
    ([T, T, F, T], [T, F, T, T]),                    # TP2, FN1, FP1, TN0（fp = fn）
    ([T, T, T, F, F], [T, F, T, T, T]),              # TP2, FN1, FP2, TN0（fp ≠ fn）
    ([T, T, T, T, F], [T, F, F, F, T]),              # TP1, FN3, FP1, TN0（fp ≠ fn）
    ([T, T, F, F, F, F], [T, F, T, T, F, F]),        # TP1, FN1, FP2, TN2（fp ≠ fn，TN あり）
    ([T, F, T, T, F], [T, T, F, F, F]),              # TP1, FN2, FP1, TN1（fp ≠ fn，TN あり）
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok, log = True, []
    for act, prd in CASES:
        exp_cnt, exp_out = expected(act, prd)
        try:
            got_cnt, got_out = evaluate(Array(act), Array(prd), a, b)
            good = got_out == exp_out
            log.append(f"(tp,fp,fn)={got_cnt} 出力({got_out[0]:.3f},{got_out[1]:.3f})"
                       + ("" if good else f"×(正しくは{exp_cnt} 出力({exp_out[0]:.3f},{exp_out[1]:.3f}))"))
        except Exception as ex:
            good = False
            log.append(f"エラー {type(ex).__name__}: {ex}")
        ok = ok and good
    notes[mark] = "；".join(log)
    if ok:
        correct.append(mark)
    print(mark, ok, notes[mark])

report(correct, notes)
