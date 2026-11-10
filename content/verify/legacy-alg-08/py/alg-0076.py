"""
alg-0076：予約時間帯の重なりの判定（関数 overlap）の検証
------------------------------------------------
問題の要約：
  時間帯 (s, e) は開始時刻を含み，終了時刻を含まない（半開区間 [s, e)）。
  overlap(s1, e1, s2, e2) は，二つの時間帯に重なる時間があれば true を返す。
  return の式（空欄）に入れる正しいものを選ぶ。s1 < e1，s2 < e2。
確かめ方：
  「重なっている」の定義どおりの正解（1分ごとに，両方の時間帯に含まれる時刻があるか）を
  総当たりで求める関数 truth を作り，各選択肢の式の結果と比べる。
  0〜8 の範囲のすべての組（s1<e1, s2<e2）で比べるので，接するだけ・包含・離れている・
  同じ時間帯などの境界をすべて含む。問題文の例 (600,660) と (660,720) も試す。
"""
from pseudo import report


def truth(s1, e1, s2, e2):
    """定義どおり：時刻 t が [s1,e1) と [s2,e2) の両方に含まれることがあるか（分単位の総当たり）"""
    return any(s1 <= t < e1 and s2 <= t < e2 for t in range(min(s1, s2), max(e1, e2)))


OPTIONS = {
    "ア": lambda s1, e1, s2, e2: (s1 < e2) and (s2 < e1),
    "イ": lambda s1, e1, s2, e2: (s1 <= e2) and (s2 <= e1),
    "ウ": lambda s1, e1, s2, e2: (s1 < s2) and (e2 < e1),
    "エ": lambda s1, e1, s2, e2: (s2 < e1) or (s1 < e2),
}

CASES = [(s1, e1, s2, e2)
         for s1 in range(0, 9) for e1 in range(s1 + 1, 9)
         for s2 in range(0, 9) for e2 in range(s2 + 1, 9)]
EXAMPLES = [((600, 660, 660, 720), False),   # 問題文の例：重ならない
            ((600, 660, 630, 700), True),
            ((600, 720, 630, 660), True)]

correct, notes = [], {}
for mark, f in OPTIONS.items():
    ex_ok = all(f(*c) == want for c, want in EXAMPLES)
    bad = [c for c in CASES if f(*c) != truth(*c)]
    ok = ex_ok and not bad
    notes[mark] = (f"例 {'一致' if ex_ok else '不一致'}"
                   f"（(600,660),(660,720) → {f(600, 660, 660, 720)}），"
                   f"総当たり {len(CASES)} 通り中 不一致 {len(bad)} 通り"
                   + (f"（例：{bad[0]} で {f(*bad[0])}，正しくは {truth(*bad[0])}）" if bad else ""))
    if ok:
        correct.append(mark)
report(correct, notes)
