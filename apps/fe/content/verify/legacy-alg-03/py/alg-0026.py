"""
alg-0026：回文の判定（空欄 a・b の組合せ）

■ 問題の要約
  関数 isPalindrome(s) は、1文字以上の文字型の配列 s が回文なら true、そうでなければ false を返す。
  left を先頭（1）、right を末尾（要素数）から始め、両側から内側へ近づけながら s[left] と s[right] を比べる。
  while の条件（空欄 a）と、right の更新式（空欄 b）を選ぶ。

■ 確かめ方
  1. 擬似言語を1行ずつ Python に書き直し、配列は pseudo.py の Array（要素番号は1から）を使う。
     範囲の外の番号を使うと PseudoIndexError になる＝その選択肢は誤り。
  2. 問題文の例（level → true、abba → true、abca → false）と、
     境界の入力（1文字、2文字の同じ・違う、偶数個・奇数個、同じ文字の並び）で、すべての選択肢を実行する。
  3. while が終わらない選択肢を見つけるため、繰返しの回数に上限をつける。
"""
from pseudo import Array, report


class LoopGuard(Exception):
    """while が終わらない（無限ループ）とみなしたときのエラー"""


def is_palindrome(s, cond_a, expr_b):
    """
    空欄 a・b に選択肢の式を入れた isPalindrome。
    @param s 文字型の配列（Array）
    @param cond_a (left, right) → while の条件
    @param expr_b right → 新しい right の値
    @return True / False
    """
    left = 1                                    # 整数型: left ← 1
    right = s.length                            # 整数型: right ← sの要素数
    steps = 0
    while cond_a(left, right):                  # while (a)
        steps += 1
        if steps > 1000:
            raise LoopGuard("while が終わらない")
        if s[left] != s[right]:                 #   if (s[left] が s[right] と等しくない)
            return False                        #     return false
        left = left + 1                         #   left ← left + 1
        right = expr_b(right)                   #   right ← b
    return True                                 # return true


# 選択肢（解答群の表の上から ア・イ・ウ・エ）
OPTIONS = {
    "ア": (lambda l, r: l < r, lambda r: r + 1),
    "イ": (lambda l, r: l != r, lambda r: r - 1),
    "ウ": (lambda l, r: l < r, lambda r: r - 1),
    "エ": (lambda l, r: r < l, lambda r: r - 1),
}

# (入力, 期待する戻り値)。先頭3つは問題文の例
CASES = [
    ("level", True), ("abba", True), ("abca", False),
    ("a", True),                    # 1文字
    ("aa", True), ("ab", False),    # 2文字
    ("abcd", False), ("abcba", True), ("abccba", True),
    ("aaaa", True), ("aaaaa", True),
    ("abcdba", False),              # 内側だけ違う（偶数個）
    ("abxda", False),               # 内側だけ違う（奇数個）
    ("ba", False),
]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok, msgs = True, []
    for text, want in CASES:
        try:
            got = is_palindrome(Array(list(text)), a, b)
            good = got == want
            why = f"{text} → {got}（期待 {want}）"
        except Exception as e:      # 範囲の外の番号・無限ループは「誤り」の根拠
            good, why = False, f"{text} → 実行時エラー：{e}"
        print(mark, why, "OK" if good else "NG")
        if not good:
            ok = False
            msgs.append(why)
    notes[mark] = "全ケースで期待どおり" if ok else "；".join(msgs[:4])
    if ok:
        correct.append(mark)

report(correct, notes)
