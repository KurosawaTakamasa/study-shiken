"""
alg-0033：秒数から時・分・秒への変換（検証用）

■ 問題の要約
  手続 printTime(sec) は，0以上の整数 sec を「時間」「分」「秒」に分けて出力する。
  例：printTime(3725) → 1，2，5 の順に出力。
  空欄 a（分 m の式）と b（秒 s の式）の組合せを選ぶ。

■ 確かめ方
  各選択肢の式を printTime に入れて実行し，「正しい答え」と比べる。
  正しい答えは，Python で「時 = sec // 3600，残り = sec - 時*3600，分 = 残り // 60，秒 = 残り - 分*60」
  と，問題のプログラムとは別の書き方で作る（同じ式で答えを作ると検証にならないため）。
  問題文の例 3725 に加え，0，59，60，3599，3600，3661，86399 などの境界の値で試す。
"""
from pseudo import div, mod, report


def print_time(sec, a, b):
    """擬似言語の printTime を書き直したもの。出力の代わりに (h, m, s) を返す。"""
    h = div(sec, 3600)          # 整数型: h ← sec ÷ 3600 の商
    m = a(sec)                  # 整数型: m ← [a]
    s = b(sec)                  # 整数型: s ← [b]
    return (h, m, s)            # h の値，m の値，s の値 をこの順に出力する


def expected(sec):
    """別の方法で求めた正しい「時・分・秒」"""
    h = sec // 3600
    rest = sec - h * 3600
    m = rest // 60
    return (h, m, rest - m * 60)


OPTIONS = {
    "ア": (lambda sec: div(mod(sec, 3600), 60), lambda sec: mod(sec, 60)),
    "イ": (lambda sec: div(mod(sec, 3600), 60), lambda sec: mod(sec, 3600)),
    "ウ": (lambda sec: mod(sec, 60), lambda sec: div(mod(sec, 3600), 60)),
    "エ": (lambda sec: div(sec, 60), lambda sec: mod(sec, 60)),
}

# 問題文の例（3725 → 1, 2, 5）を先に確かめておく
assert expected(3725) == (1, 2, 5)

CASES = [3725, 0, 1, 59, 60, 61, 3599, 3600, 3661, 7322, 86399, 90061]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        wrong = [(sec, print_time(sec, a, b), expected(sec)) for sec in CASES
                 if print_time(sec, a, b) != expected(sec)]
        ok = not wrong
        ex = print_time(3725, a, b)
        if ok:
            notes[mark] = f"全{len(CASES)}件で正しい。printTime(3725) の出力 {ex}"
        else:
            sec, got, exp = wrong[0]
            notes[mark] = (f"printTime(3725) の出力 {ex}。{len(wrong)}件で誤り。"
                           f"例：sec={sec} で {got}（正しくは {exp}）")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])

report(correct, notes)
