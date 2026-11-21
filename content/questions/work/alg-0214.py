"""
alg-0214（文字列の中の語を，重ならないように左から順に置き換える）のトレース表を作るプログラム。
空欄 a に正解（i ← i + m）を入れて replaceWord("x===y====z", "==", "=") を動かし，
while の繰返しの1回ごとに，i・一致したかどうか・結果に追加した文字列・その時点の result を，
トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たし，誤りの選択肢が，
よくある間違いをしたときの結果であることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def substr(s, i, k):
    """擬似言語の substr(s, i, k)：s の i 文字目（1から数える）から k 文字"""
    return s[i - 1 : i - 1 + k]


def replace_word(text, frm, to, step="i + m", loop="i ≦ n", trace=False):
    """
    step：一致した後の i の進め方（空欄 a）。"i + m" が正解，"i + 1" は重ねて置き換える誤り。
    loop："i + m − 1 ≦ n" は，末尾の残りの文字を落とす読み違え。
    """
    result = ""
    i = 1
    n = len(text)
    m = len(frm)
    while (i <= n) if loop == "i ≦ n" else (i + m - 1 <= n):
        start = i
        if i + m - 1 <= n and substr(text, i, m) == frm:
            result = result + to
            added = to
            matched = "一致"
            i = i + m if step == "i + m" else i + 1
        else:
            added = substr(text, i, 1)
            result = result + added
            matched = "不一致"
            i = i + 1
        if trace:
            emit([start, matched, '"' + added + '"', '"' + result + '"'])
    return result


TEXT, FROM, TO = "x===y====z", "==", "="
CORRECT = replace_word(TEXT, FROM, TO, trace=True)
assert CORRECT == "x==y==z"


def rescan(text, frm, to):
    """誤解：置き換えた結果をもう一度調べ，from がなくなるまで置き換え続ける"""
    s = text
    while True:
        t = replace_word(s, frm, to)
        if t == s:
            return s
        s = t


CHOICES = {
    "ア": ("i ← i + 1", "x===y====z"),
    "イ": ("i ← i + m", "x==y==z"),
    "ウ": ("i ← i + m", "x=y=z"),
    "エ": ("i ← i + m", "x==y=="),
    "オ": ("i ← i + 1", "x=y=z"),
}
assert replace_word(TEXT, FROM, TO, step="i + 1") == CHOICES["ア"][1]  # 重ねて置き換えた
assert rescan(TEXT, FROM, TO) == CHOICES["ウ"][1]  # 結果をもう一度調べた
assert replace_word(TEXT, FROM, TO, loop="i + m − 1 ≦ n") == CHOICES["エ"][1]  # 末尾を落とした


# 正解の一意性：a が仕様（重ならないように左から置き換える）どおりで，
# かつ b がこのプログラムの結果と一致するのは「イ」だけ。
# 仕様どおりかは，Python の str.replace（重ならずに左から置き換える）と多くの例で比べる。
def a_is_correct(a):
    import itertools

    step = a.replace("i ← ", "")
    for n in range(0, 7):
        for t in itertools.product("ab", repeat=n):
            t = "".join(t)
            for frm in ["a", "aa", "ab", "aba", "aaa"]:
                if replace_word(t, frm, "X", step=step) != t.replace(frm, "X"):
                    return False
    return True


assert [k for k, (a, b) in CHOICES.items() if a_is_correct(a) and b == CORRECT] == ["イ"]
