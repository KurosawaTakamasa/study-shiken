"""
alg-0021：駐車料金の計算（空欄1つ）
  規則：最初の30分は無料。30分を超えた分は30分ごとに200円（端数は30分に切り上げ）。上限1,200円。
  例：30分→0円、31分→200円、60分→200円、61分→400円。
確かめ方：
  関数 fee を擬似言語どおりに書き直し、空欄に各選択肢の式を入れて実行する。
  規則から直接計算した「期待値」と、0〜300分のすべての分数で比べる
  （例の値と、境界 0, 30, 31, 60, 61, 210, 211 などを含む）。
"""
from pseudo import div, report


def fee(minutes, blank):
    # ○整数型: fee(整数型: minutes)
    # 整数型: f
    if minutes <= 30:              # if (minutes ≦ 30)
        return 0                   #   return 0
    f = blank(minutes) * 200       # f ← (空欄) × 200
    if f > 1200:                   # if (f > 1200)
        f = 1200                   #   f ← 1200
    return f                       # return f


def expected(minutes):
    """規則から直接計算した正しい料金（検証の基準）"""
    over = max(0, minutes - 30)            # 30分を超えた時間
    units = -(-over // 30)                 # 30分単位に切り上げ（over は0以上なので // で問題ない）
    return min(units * 200, 1200)          # 上限1,200円


# 解答群は list ブロック（ア〜エの順）
OPTIONS = {
    "ア": lambda m: div(m - 30, 30),            # (minutes − 30) ÷ 30 の商
    "イ": lambda m: div(m - 30, 30) + 1,        # (minutes − 30) ÷ 30 の商 + 1
    "ウ": lambda m: div(m - 30 + 29, 30),       # (minutes − 30 + 29) ÷ 30 の商
    "エ": lambda m: div(m + 29, 30),            # (minutes + 29) ÷ 30 の商
}

# 問題文の例が、規則から作った期待値と合っているかを先に確かめる
EXAMPLES = {30: 0, 31: 200, 60: 200, 61: 400}
for m, y in EXAMPLES.items():
    assert expected(m) == y

INPUTS = list(range(0, 301))

correct, notes = [], {}
for mark, blank in OPTIONS.items():
    ex = {m: fee(m, blank) for m in EXAMPLES}
    bad = [(m, fee(m, blank), expected(m)) for m in INPUTS if fee(m, blank) != expected(m)]
    if not bad:
        correct.append(mark)
        notes[mark] = f"例 {ex} がすべて一致。0〜300分のすべてで規則どおり"
    else:
        notes[mark] = f"例の結果 {ex}。不一致 {len(bad)} 件、最初の例（分, 結果, 正しい値）={bad[:3]}"
    print(mark, notes[mark])

report(correct, notes)
