"""
alg-0227（重さの区分と地域の番号で二次元配列の料金表を引く送料の計算）のトレース表を作るプログラム。
空欄 a に正解（w ≦ 5）を入れて関数 shipping を動かし，設問の二つの呼出しについて，
呼出し・w・area・求めた区分 c・戻り値を，トレース表の1行として出力します。
あわせて，解答群のうち正解の組合せだけが正しい動きの結果と一致し，誤りの選択肢が，
よくある誤解（境界の重さを上の区分に入れる，行と列を逆に引く，区分の番号が1ずれる）から
来ることを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array2D


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


# 料金表：行が地域の番号（1〜3），列が区分の番号（1〜3）。要素番号は1から始まる
FEE = Array2D([
    [600, 800, 1100],
    [700, 950, 1300],
    [900, 1200, 1600],
])


def shipping(w, area, le=True, swap=False, shift=0, trace=False):
    """
    le=False   … 空欄 a を w < 5 にしたとき（5 kg ちょうどが区分3になる）
    swap=True  … fee[area, c] を fee[c, area] と，行と列を逆に引いたとき
    shift=1    … 区分の番号が1ずれて，一つ右の列を読んだとき
    """
    if w <= 2:
        c = 1
    elif (w <= 5) if le else (w < 5):
        c = 2
    else:
        c = 3
    col = c + shift
    if col > FEE.cols:  # 範囲の外は，ずれたまま最後の列を読んだことにはしない（今回の設問では起きない）
        raise IndexError
    r = FEE[col, area] if swap else FEE[area, col]
    if trace:
        emit([f"shipping({w}, {area})", w, area, c, r])
    return r


def answer(**kw):
    return f"{shipping(5, 3, **kw)}，{shipping(2, 2, **kw)}"


CORRECT = f"{shipping(5, 3, trace=True)}，{shipping(2, 2, trace=True)}"
assert CORRECT == "1200，700"

CHOICES = {
    "ア": ("w < 5", "1600，700"),
    "イ": ("w < 5", "1200，700"),
    "ウ": ("w ≦ 5", "1200，700"),
    "エ": ("w ≦ 5", "1300，800"),
    "オ": ("w ≦ 5", "1600，950"),
}
assert answer(le=False) == CHOICES["ア"][1]  # 5 kg ちょうどを上の区分に入れた
assert answer(swap=True) == CHOICES["エ"][1]  # 行と列を逆に引いた
assert answer(shift=1) == CHOICES["オ"][1]  # 区分の番号が1ずれた
# 空欄 a は「2 kg を超え 5 kg 以下」を区分2にする条件なので w ≦ 5。正解は一つだけ
assert [k for k, (a, v) in CHOICES.items() if a == "w ≦ 5" and v == CORRECT] == ["ウ"]
assert len(set(CHOICES.values())) == len(CHOICES)
