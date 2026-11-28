"""
alg-0032：得点の度数分布（histogram）の空欄を埋める問題
  0〜100点の得点を10点ごとの区間に分け、要素数11の配列 cnt に人数を数える。
  要素番号1 = 0〜9点、…、要素番号10 = 90〜99点、要素番号11 = 100点。
確かめ方：
  空欄 k に解答群ア〜エの式を入れて histogram を実行し、
  Python で別に数えた「正しい度数分布」と一致するかを比べる。
  境界の得点（0, 9, 10, 99, 100）を必ず入れる。範囲外の番号は PseudoIndexError で誤りと分かる。
"""
from pseudo import Array, div, mod, report


def histogram(scores, k_expr):
    cnt = Array.of_length(11, 0)                # 整数型の配列: cnt ← {11個の 0}
    for i in range(1, scores.length + 1):       # for (i を 1 から scoresの要素数 まで 1 ずつ増やす)
        k = k_expr(scores, i)                   #   k ← {{}}
        cnt[k] = cnt[k] + 1                     #   cnt[k] ← cnt[k] + 1
    return cnt                                  # return cnt


def expected(scores):
    """問題文の説明どおりの度数分布を、擬似言語とは別のやり方で作る（答え合わせ用）"""
    out = [0] * 11
    for s in scores:
        if s == 100:
            out[10] += 1                        # 要素番号11（100点）
        else:
            out[s // 10] += 1                   # 0〜9点→要素番号1、…
    return out


OPTIONS = {
    "ア": lambda sc, i: div(sc[i] + 9, 10),     # (scores[i] + 9) ÷ 10 の商
    "イ": lambda sc, i: div(sc[i], 10),         # scores[i] ÷ 10 の商
    "ウ": lambda sc, i: mod(sc[i], 10) + 1,     # scores[i] mod 10 + 1
    "エ": lambda sc, i: div(sc[i], 10) + 1,     # scores[i] ÷ 10 の商 + 1
}

CASES = [
    [0, 9, 10, 19, 55, 90, 99, 100],   # 境界をまとめて
    [100],                             # 100点だけ
    [0],                               # 0点だけ（要素番号0になる式を見つける）
    [5, 15, 25, 35, 45],               # ふつうの値
    [10, 20, 30],                      # 10の倍数ちょうど（ア が1つずれる）
    [],                                # 空の配列
]

correct, notes = [], {}
for mark, f in OPTIONS.items():
    try:
        got = [histogram(Array(c), f).to_list() for c in CASES]
        exp = [expected(c) for c in CASES]
        ok = got == exp
        bad = [(c, g, e) for c, g, e in zip(CASES, got, exp) if g != e]
        notes[mark] = "全ケース一致" if ok else f"不一致：入力 {bad[0][0]} の結果 {bad[0][1]}（期待 {bad[0][2]}）"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    print(mark, notes[mark])
    if ok:
        correct.append(mark)
report(correct, notes)
