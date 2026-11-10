"""
alg-0103 の検証：単語の数え上げ（関数 countWords）
------------------------------------------------------------
問題の要約：
  英字と空白から成る文字列 s の，空白で区切られた単語の個数を返す。
  空欄 a は elseif の条件，空欄 b は countWords("  I have  a pen ") の戻り値。
確かめ方：
  擬似言語を一行ずつ書き直し（文字は1文字目から数える），空欄 a に各選択肢の条件を入れて実行する。
  例の戻り値が選択肢の b と一致し，さらに境界の入力でも Python の split() による正しい単語数と
  一致するものを正解とする。
"""
from pseudo import report


def countWords(s, cond):
    cnt = 0                                  # 整数型: cnt ← 0
    inWord = False                           # 論理型: inWord ← false
    for i in range(1, len(s) + 1):           # for (i を 1 から sの文字数 まで 1 ずつ増やす)
        c = s[i - 1]                         #   c ← s の i 文字目の文字（Python の文字列は0からなので i−1）
        if c == " ":                         #   if (c が " " と等しい)
            inWord = False                   #     inWord ← false
        elif cond(c, inWord):                #   elseif (a)
            cnt = cnt + 1                    #     cnt ← cnt + 1
            inWord = True                    #     inWord ← true
    return cnt                               # return cnt


OPTIONS = {
    "ア": (lambda c, w: c != " ", 4),        # c が " " と等しくない
    "イ": (lambda c, w: w is False, 4),      # inWord が false と等しい
    "ウ": (lambda c, w: w is False, 5),
    "エ": (lambda c, w: w is True, 4),       # inWord が true と等しい
}
EXAMPLE = "  I have  a pen "
EXTRA = ["", " ", "   ", "a", "abc", "ab cd", " ab  cd ", "a b c d e",
         "ab ", " a", "a  b"]   # レビューで追加：末尾・先頭の空白，2つ続く空白

correct, notes = [], {}
for mark, (cond, b) in OPTIONS.items():
    try:
        got = countWords(EXAMPLE, cond)
        ok_b = got == b
        extra = {s: (countWords(s, cond), len(s.split())) for s in EXTRA}
        ok_extra = all(x == y for x, y in extra.values())
        ok = ok_b and ok_extra
        notes[mark] = f"例の戻り値={got}（b={b}，一致={ok_b}），境界の入力 (結果, 正しい数)={extra}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
