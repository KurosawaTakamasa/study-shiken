"""
alg-0182（引用符で囲んだ部分のコンマを区切りとみなさない項目の分割）のトレース表を作るプログラム。
空欄 a に正解（(c が "," と等しい) and (not inQuote)）を入れて，
住所録の1行 1001,'鈴木,一郎',東京都,'港区1-2,3階',会員 の項目数を数え，
引用符かコンマを調べるたびに，文字の位置 i・その文字・inQuote・count を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが条件を満たすことを assert で確かめます（print はしません）。
"""
import json

QUOTE = "'"


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A_OK = '(c が "," と等しい) and (not inQuote)'
A_ALL = 'c が "," と等しい'
A_IN = '(c が "," と等しい) and inQuote'

COND = {
    A_OK: lambda c, q: c == "," and not q,
    A_ALL: lambda c, q: c == ",",
    A_IN: lambda c, q: c == "," and q,
}


def count_fields(line, a=A_OK, first=1, toggle=True, trace=False):
    """
    擬似言語の関数 countFields。
    first は count の初期値（0 にすると「最後の項目を数え忘れた」誤り），
    toggle を False にすると「引用符が閉じても inQuote を false に戻さない」誤りになります。
    """
    count = first
    in_quote = False
    for i in range(1, len(line) + 1):
        c = line[i - 1]  # line の i 文字目の文字
        if c == QUOTE:
            in_quote = (not in_quote) if toggle else True
        elif COND[a](c, in_quote):
            count += 1
        if trace and c in (QUOTE, ","):
            emit([i, c, "true" if in_quote else "false", count])
    return count


def expected(line):
    """確かめ用：引用符の外のコンマで区切ったときの項目数を，別の方法（1項目ずつ切り出す）で求める"""
    fields, cur, q = [], "", False
    for c in line:
        if c == QUOTE:
            q = not q
        elif c == "," and not q:
            fields.append(cur)
            cur = ""
            continue
        cur += c
    fields.append(cur)
    return len(fields)


LINE = "1001,'鈴木,一郎',東京都,'港区1-2,3階',会員"
CORRECT = count_fields(LINE, trace=True)
assert CORRECT == 5 == expected(LINE)

CHOICES = {
    "ア": (A_ALL, 5),
    "イ": (A_ALL, 7),
    "ウ": (A_IN, 3),
    "エ": (A_OK, 2),
    "オ": (A_OK, 4),
    "カ": (A_OK, 5),
}
# 誤りの選択肢の値が，どの誤りから来るかを確かめる
assert count_fields(LINE, a=A_ALL) == 7  # 引用符の中でも区切った
assert count_fields(LINE, a=A_IN) == 3  # 引用符の中のコンマだけで区切った
assert count_fields(LINE, first=0) == 4  # 最後の項目を数え忘れた
assert count_fields(LINE, toggle=False) == 2  # 引用符が閉じたときに反転し忘れた

TESTS = [LINE, "a,b,c", "'a,b',c", "a,'b,c,d'", "'x'", "p,'q',r,'s,t'"]
ok = [
    k
    for k, (a, b) in CHOICES.items()
    if all(count_fields(t, a) == expected(t) for t in TESTS) and b == CORRECT
]
assert ok == ["カ"], ok
