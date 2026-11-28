"""
alg-0179（関数の中で引数の変数を書き換えても呼出し元は変わらない：値で渡す引数）のトレース表を作るプログラム。
手続 main を1文ずつ動かし，文を実行した直後の a，b，c を，トレース表の1行として出力します。
あわせて，誤りの選択肢が，それぞれの取り違え（戻り値を受け取らなくても呼出し元の変数が変わる／
上限の 100 を見落とす／戻り値を代入しても変わらない）から出てくる値であること，
正解の選択肢がただ一つであることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def add_bonus(score, cap=True):
    # 仮引数 score を書き換えるが，Python の整数も値として渡されるので，呼出し元の変数は変わらない
    score = score + 5
    if cap and score > 100:
        score = 100
    return score


def main(by_ref="none", cap=True, assign_works=True, trace=False):
    """
    @param by_ref "none"  … 呼出し元の変数は変わらない（正しい動き）
                  "all"   … 呼び出すたびに，引数に書いた変数も書き換わる，という取り違え
                  "first" … 戻り値を使わない呼出しだけ，引数に書いた変数が書き換わる，という取り違え
    @param cap False は，100 を超えたら 100 にする処理の見落とし
    @param assign_works False は，b ← addBonus(b) でも b は変わらない，という取り違え
    """
    v = {"a": 62, "b": 98, "c": "−"}

    def row(stmt):
        if trace:
            emit([stmt, v["a"], v["b"], v["c"]])

    def call(arg, unused):
        r = add_bonus(v[arg], cap)
        if by_ref == "all" or (by_ref == "first" and unused):
            v[arg] = r
        return r

    row("（初期値）")
    call("a", unused=True)
    row("addBonus(a)")
    r = call("b", unused=False)
    if assign_works:
        v["b"] = r
    row("b ← addBonus(b)")
    v["c"] = call("a", unused=False)
    row("c ← addBonus(a)")
    return "，".join(str(v[k]) for k in ("a", "b", "c"))


CORRECT = main(trace=True)
assert CORRECT == "62，100，67"

CHOICES = {
    "ア": "62，98，67",
    "イ": "62，103，67",
    "ウ": "67，100，72",
    "エ": "72，100，72",
    "オ": "62，100，67",
}
assert main(assign_works=False) == CHOICES["ア"]  # 戻り値を代入しても b は変わらない，と考えた
assert main(cap=False) == CHOICES["イ"]  # 上限の処理を見落とした
assert main(by_ref="first") == CHOICES["ウ"]  # 戻り値を使わない呼出しで a が書き換わる，と考えた
assert main(by_ref="all") == CHOICES["エ"]  # 呼び出すたびに a が書き換わる，と考えた
assert len(set(CHOICES.values())) == len(CHOICES)
assert [k for k, val in CHOICES.items() if val == CORRECT] == ["オ"]
