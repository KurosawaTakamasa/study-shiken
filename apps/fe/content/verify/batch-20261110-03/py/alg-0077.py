# alg-0077 曜日の計算：各選択肢を names の要素番号に入れて実行する（範囲の外はエラー）
from pseudo import Array, mod, report

OPTIONS = {
    "ア": lambda d: mod(d + 5, 7),
    "イ": lambda d: mod(d, 7) + 5,
    "ウ": lambda d: mod(d + 4, 7),
    "エ": lambda d: mod(d + 4, 7) + 1,
}
def weekday(d, f):
    names = Array(["日", "月", "火", "水", "木", "金", "土"])
    return names[f(d)]
truth = ["木", "金", "土", "日", "月", "火", "水"]   # 2026/1/1 が木曜日
correct, notes = [], {}
for mark, f in OPTIONS.items():
    try:
        got = [weekday(d, f) for d in range(0, 30)]
        ok = got == [truth[d % 7] for d in range(30)]
        notes[mark] = f"d=0〜6 の結果 {got[:7]}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
