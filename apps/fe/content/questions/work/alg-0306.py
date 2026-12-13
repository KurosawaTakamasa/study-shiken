"""
alg-0306（自分に値がなければ，参照している既定の設定をたどって値を探す設定のクラス）のトレース表を作るプログラム。
手続 main の set の文を1つ実行するたびに，std・a・b・c がそれぞれ自分でもっている項目（keys と vals）を，
トレース表の1行として出力します。
あわせて，解答群のうち正解（イ）だけが問題文どおりのクラスの動きと一致し，
誤りの選択肢がそれぞれの取り違えから出てくることを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


class Setting:
    """mode で，取り違えた読み方を切り替える。
    ok：問題文どおり
    copy：生成したときに，既定の設定の項目を写して持つ（その後の既定の設定の変更は届かない）と誤解
    skip：c が参照する既定の設定も std だ（a を飛ばす）と誤解
    through：set は，参照先をたどって項目が見つかった設定の値を書き換えると誤解
    basefirst：get は，参照している既定の設定を先に調べ，そこになければ自分の値を使うと誤解"""

    def __init__(self, base, mode="ok"):
        self.keys = []
        self.vals = []
        self.base = base
        self.mode = mode
        if mode == "copy" and base is not None:
            self.keys = list(base.keys)
            self.vals = list(base.vals)
            self.base = None

    def find(self, key):
        for i in range(1, len(self.keys) + 1):
            if self.keys[i - 1] == key:
                return i
        return 0

    def set(self, key, v):
        if self.mode == "through":
            t = self
            while t is not None:
                i = t.find(key)
                if i > 0:
                    t.vals[i - 1] = v
                    return
                t = t.base
        i = self.find(key)
        if i > 0:
            self.vals[i - 1] = v
        else:
            self.keys.append(key)
            self.vals.append(v)

    def get(self, key):
        if self.mode == "basefirst" and self.base is not None:
            r = self.base.get(key)
            if r != -1:
                return r
        i = self.find(key)
        if i > 0:
            return self.vals[i - 1]
        if self.base is not None and self.mode != "basefirst":
            return self.base.get(key)
        return -1

    def show(self):
        if not self.keys:
            return "（なし）"
        return "，".join(f"{k}={v}" for k, v in zip(self.keys, self.vals))


def main(mode="ok", trace=False):
    std = Setting(None, mode)
    a = b = c = None

    def row(text):
        if trace:
            emit([text] + [x.show() if x is not None else "―" for x in (std, a, b, c)])

    std.set("size", 10)
    row('std.set("size", 10)')
    std.set("wait", 30)
    row('std.set("wait", 30)')
    a = Setting(std, mode)
    b = Setting(std, mode)
    c = Setting(std if mode == "skip" else a, mode)
    a.set("size", 12)
    row('a.set("size", 12)')
    c.set("wait", c.get("wait") + 5)
    row('c.set("wait", c.get("wait") + 5)')
    std.set("wait", 40)
    row('std.set("wait", 40)')
    b.set("size", c.get("size") + 1)
    row('b.set("size", c.get("size") + 1)')
    std.set("size", 20)
    row('std.set("size", 20)')
    a.set("wait", b.get("wait") - 15)
    row('a.set("wait", b.get("wait") − 15)')
    out = [c.get("size"), b.get("size"), a.get("wait"), c.get("wait")]
    return "，".join(str(v) for v in out)


CORRECT = main(trace=True)
assert CORRECT == "12，13，25，35"

CHOICES = {
    "ア": "10，11，15，35",
    "イ": "12，13，25，35",
    "ウ": "20，11，25，35",
    "エ": "20，20，25，25",
    "オ": "20，20，40，40",
}
assert main("copy") == CHOICES["ア"]
assert main("skip") == CHOICES["ウ"]
assert main("through") == CHOICES["エ"]
assert main("basefirst") == CHOICES["オ"]
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["イ"]
assert len(set(CHOICES.values())) == len(CHOICES)
