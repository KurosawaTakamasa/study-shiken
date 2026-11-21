# alg-0227：送料の計算。空欄 a を入れた shipping を，表1の区分（仕様）と比べ，さらに b の値を確かめる。
from pseudo import Array2D, report

fee = Array2D([[600, 800, 1100], [700, 950, 1300], [900, 1200, 1600]])


def shipping(w, area, a):
    if w <= 2:
        c = 1
    elif a(w):
        c = 2
    else:
        c = 3
    return fee[area, c]


def spec(w, area):                       # 表1・表2 から直接求める送料（正しい答え）
    c = 1 if w <= 2 else (2 if w <= 5 else 3)
    return fee[area, c]


A = {"w < 5": lambda w: w < 5, "w ≦ 5": lambda w: w <= 5}
OPTIONS = {
    "ア": ("w < 5", [1600, 700]),
    "イ": ("w < 5", [1200, 700]),
    "ウ": ("w ≦ 5", [1200, 700]),
    "エ": ("w ≦ 5", [1300, 800]),
    "オ": ("w ≦ 5", [1600, 950]),
}
# 境界を含む重さで仕様どおりかを試す
WS = [0.5, 2, 2.1, 4.9, 5, 5.1, 10]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    fits = all(shipping(w, ar, A[a]) == spec(w, ar) for w in WS for ar in (1, 2, 3))
    got = [shipping(5, 3, A[a]), shipping(2, 2, A[a])]
    expected = [spec(5, 3), spec(2, 2)]
    ok = fits and b == expected
    notes[mark] = f"a={a}：表1どおり {'○' if fits else '×（5kg ちょうどが区分3になる）'}，この a での戻り値 {got}，正しい戻り値 {expected}，選択肢 b {b}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
