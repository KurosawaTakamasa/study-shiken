"""
alg-0209（範囲の外の値を受け付けない設定用のメソッドと，拒否した回数）のトレース表を作るプログラム。
クラス Thermostat（業務用の冷蔵庫の設定温度）を問題文どおりに動かし，main でメソッドを呼び出すたびに，
呼出し・戻り値・temp・rejected をトレース表の1行として出力します。
あわせて，誤りの選択肢が，よくある読み違え（範囲の外の値を端の値に丸める，拒否しても値を変える，
境界の値を拒否する）をしたときの結果であり，正解とは一致しないことを assert で確かめます（print はしません）。
"""
import json


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(v):
    """負の数は問題文と同じ全角の「−」で書く"""
    if isinstance(v, bool):
        return "true" if v else "false"
    return str(v).replace("-", "−")


class Thermostat:
    def __init__(self, low, high, t, mode="correct"):
        # mode：correct＝問題文どおり，clamp＝範囲の外を端の値に丸める，
        #       always＝拒否しても値を変える，strict＝境界の値も拒否する
        self.low = low
        self.high = high
        self.temp = t
        self.rejected = 0
        self.mode = mode
        self.via_change = False

    def set_temp(self, t):
        if self.mode == "strict":
            ok = self.low < t < self.high
        else:
            ok = self.low <= t <= self.high
        if ok:
            self.temp = t
            return True
        if not (self.mode == "nocount" and self.via_change):
            self.rejected += 1
        if self.mode == "clamp":
            self.temp = self.low if t < self.low else self.high
        elif self.mode == "always":
            self.temp = t
        return False

    def change(self, d):
        # nocount＝change から呼び出した setTemp の拒否は数えないと考えたときの動き
        self.via_change = True
        r = self.set_temp(self.temp + d)
        self.via_change = False
        return r


CALLS = [("setTemp", 12), ("change", -5), ("change", -4), ("setTemp", 10), ("change", 2), ("change", -9)]


def main(mode="correct", trace=False):
    th = Thermostat(1, 10, 5, mode)
    for name, arg in CALLS:
        r = th.set_temp(arg) if name == "setTemp" else th.change(arg)
        if trace:
            emit([f"th.{name}({fmt(arg)})", fmt(r), fmt(th.temp), th.rejected])
    return f"{fmt(th.temp)}，{th.rejected}"


CORRECT = main(trace=True)
assert CORRECT == "1，3", CORRECT

CHOICES = {
    "ア": "1，3",
    "イ": "1，2",
    "ウ": "3，2",
    "エ": "7，5",
    "オ": "1，1",
}
assert main("clamp") == CHOICES["イ"], main("clamp")  # 範囲の外を端の値に丸める（拒否の回数も変わる）
assert main("always") == CHOICES["ウ"], main("always")  # 拒否しても値を変える
assert main("strict") == CHOICES["エ"], main("strict")  # 境界の値も拒否する
assert main("nocount") == CHOICES["オ"], main("nocount")  # change 経由の拒否を数えない
assert [k for k, v in CHOICES.items() if v == CORRECT] == ["ア"]
assert len(set(CHOICES.values())) == len(CHOICES)
