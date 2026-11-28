"""
alg-0030：得点による評価の判定（空欄 a・b の組合せ）
  表：80以上→"A"、60以上80未満→"B"、40以上60未満→"C"、40未満→"D"。
確かめ方：
  grade を擬似言語どおりに書き直し、a・b に各選択肢を入れて、0〜100 のすべての score で表の評価と比べる
  （境界 39, 40, 59, 60, 79, 80 を含む）。
"""
from pseudo import report


def grade(score, a, b):
    # ○文字列型: grade(整数型: score)
    if score < 40:          # if (score < 40)
        return "D"          #   return "D"
    elif a(score):          # elseif (a)
        return "C"          #   return "C"
    elif b(score):          # elseif (b)
        return "B"          #   return "B"
    else:                   # else
        return "A"          #   return "A"
                            # endif


def expected(score):
    """表「score と評価」をそのまま書き写したもの（検証の基準）"""
    if score >= 80:
        return "A"
    if score >= 60:
        return "B"
    if score >= 40:
        return "C"
    return "D"


OPTIONS = {
    "ア": (lambda s: s < 60, lambda s: s < 80),
    "イ": (lambda s: s < 80, lambda s: s < 60),
    "ウ": (lambda s: s <= 60, lambda s: s <= 80),
    "エ": (lambda s: s >= 40, lambda s: s >= 60),
}

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [(s, grade(s, a, b), expected(s)) for s in range(0, 101) if grade(s, a, b) != expected(s)]
    border = {s: grade(s, a, b) for s in (39, 40, 59, 60, 79, 80, 100)}
    if not bad:
        correct.append(mark)
        notes[mark] = f"境界 {border}。0〜100 すべて表どおり"
    else:
        notes[mark] = f"境界 {border}。不一致 {len(bad)} 件、例（score, 結果, 正しい評価）={bad[:3]}"
    print(mark, notes[mark])

report(correct, notes)
