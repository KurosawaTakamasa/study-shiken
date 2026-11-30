"""
alg-0258（同じ利用者が重ねて取得できるロックのクラス：取得した回数だけ解放すると空きになる）のトレース表を作るプログラム。
空欄 a に正解（owner = w）を入れて手続 main を動かし，操作を1つ行うたびに，
owner・count の値と出力した文字を，トレース表の1行として出力します。
あわせて，次のことを assert で確かめます（print はしません）。
  (1) 空欄 a の候補のうち「owner = w」だけが，問題文の決まり（所有者以外の解放は無視する）を
      でたらめな操作の並びの全てで守ること
  (2) 解答群のうち正解（ア）の行だけが，a と記述中の b の両方で正しいこと
  (3) 誤りの選択肢の b が，それぞれの取り違えから出てくること
"""
import json
import random


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


A = {
    "owner = w": lambda lk, w: lk.owner == w,
    "count > 0": lambda lk, w: lk.count > 0,
    "owner ≠ \"\"": lambda lk, w: lk.owner != "",
}


class Lock:
    """a：release の空欄 a の式
    free_at_once：解放を1回すると，重ねた取得の回数にかかわらず空きになると誤解したとき
    no_reenter：持ち主がもう一度取得すると false が返ると誤解したとき（count は増えない）"""

    def __init__(self, a="owner = w", free_at_once=False, no_reenter=False):
        self.owner = ""
        self.count = 0
        self.a = a
        self.free_at_once = free_at_once
        self.no_reenter = no_reenter

    def acquire(self, w):
        if self.owner == "":
            self.owner = w
            self.count = 1
            return True
        elif self.owner == w and not self.no_reenter:
            self.count = self.count + 1
            return True
        return False

    def release(self, w):
        if A[self.a](self, w):
            self.count = self.count - 1
            if self.count == 0 or self.free_at_once:
                self.owner = ""
                self.count = 0


OPS = [("acquire", "A"), ("acquire", "A"), ("release", "A"), ("acquire", "B"),
       ("release", "B"), ("acquire", "B"), ("release", "A"), ("acquire", "B")]


def main(trace=False, **kw):
    lk = Lock(**kw)
    out = ""
    for name, w in OPS:
        mark = "―"
        if name == "acquire":
            mark = "○" if lk.acquire(w) else "×"
            out += mark
        else:
            lk.release(w)
        if trace:
            emit([f'lk.{name}("{w}")', f'"{lk.owner}"', lk.count, mark])
    return out


CORRECT_A = "owner = w"
CORRECT_B = main(trace=True)
assert CORRECT_B == "○○××○"


def model_ok(a):
    """問題文の決まりどおりに動く見本（持ち主と回数を別に数える）と，空欄 a を入れたクラスを，
    でたらめな操作の並び 3000 通りで比べる。"""
    rnd = random.Random(20261130)
    for _ in range(3000):
        lk = Lock(a=a)
        owner, count = "", 0
        for _ in range(12):
            name, w = rnd.choice(["acquire", "release"]), rnd.choice("ABC")
            if name == "acquire":
                if owner == "" or owner == w:
                    exp = True
                    owner, count = w, count + 1
                else:
                    exp = False
                if lk.acquire(w) != exp:
                    return False
            else:
                if owner == w:          # 持ち主の解放だけを数える
                    count -= 1
                    if count == 0:
                        owner = ""
                lk.release(w)
            if (lk.owner, lk.count) != (owner, count):
                return False
    return True


assert [a for a in A if model_ok(a)] == [CORRECT_A]

CHOICES = {
    "ア": ("owner = w", "○○××○"),
    "イ": ("owner = w", "○○○○○"),
    "ウ": ("owner = w", "○×○○×"),
    "エ": ("count > 0", "○○×○○"),
    "オ": ("count > 0", "○○××○"),
}
assert [k for k, (a, b) in CHOICES.items() if a == CORRECT_A and b == CORRECT_B] == ["ア"]
assert main(free_at_once=True) == CHOICES["イ"][1]
assert main(no_reenter=True) == CHOICES["ウ"][1]
assert main(a="count > 0") == CHOICES["エ"][1]
# オ：a を count > 0 にした上で，b は正しいプログラムの出力のまま選んだもの（a が誤り）
assert len(set(CHOICES.values())) == len(CHOICES)
