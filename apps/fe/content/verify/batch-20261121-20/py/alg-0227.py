# alg-0227：重さの区分（表1：2kg を超え 5kg 以下が区分2）と料金表の引き方
from pseudo import Array2D, report

fee = Array2D([[600, 800, 1100], [700, 950, 1300], [900, 1200, 1600]])


def make_shipping(a):
    def shipping(w, area):
        if w <= 2:
            c = 1
        elif a(w):
            c = 2
        else:
            c = 3
        return fee[area, c]
    return shipping


def table1_class(w):   # 表1そのもの
    return 1 if w <= 2 else (2 if w <= 5 else 3)


A = {"w < 5": lambda w: w < 5, "w ≦ 5": lambda w: w <= 5}
OPTIONS = {
    "ア": ("w < 5", [1600, 700]),
    "イ": ("w < 5", [1200, 700]),
    "ウ": ("w ≦ 5", [1300, 800]),
    "エ": ("w ≦ 5", [1600, 950]),
    "オ": ("w ≦ 5", [1200, 700]),
}
TEST_W = [0.5, 2, 2.1, 4.9, 5, 5.1, 10]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    f = make_shipping(A[a])
    # a が表1どおりか：全ての地域・重さで fee[area, 表1の区分] と一致するか
    a_ok = all(f(w, ar) == fee[ar, table1_class(w)] for w in TEST_W for ar in (1, 2, 3))
    got = [f(5, 3), f(2, 2)]
    ok = a_ok and got == b
    notes[mark] = f"a={a}：表1どおり={a_ok}、shipping(5,3), shipping(2,2) = {got}（選択肢 b={b}）"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
