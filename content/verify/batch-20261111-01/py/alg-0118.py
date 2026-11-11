# alg-0118：勤務時間。a の各選択肢で printWorkTime を実行し、例（9:00→17:45 で 8時間45分）と
# 日付をまたぐ場合・境界を確かめ、さらに (21,50,6,20) の出力が選択肢の b と一致するかを見る。
from pseudo import div, mod, report

def work(a, sh, sm, eh, em):
    s = sh * 60 + sm; e = eh * 60 + em
    t = a(s, e)
    return f"{div(t, 60)}時間{mod(t, 60)}分"

def ref(sh, sm, eh, em):
    t = ((eh * 60 + em) - (sh * 60 + sm)) % 1440
    return f"{t // 60}時間{t % 60}分"

OPTIONS = {
    "ア": (lambda s, e: mod(e + 1440, 1440) - s, "8時間30分"),
    "イ": (lambda s, e: mod(e - s + 1440, 1440), "8時間30分"),
    "ウ": (lambda s, e: e - s + 1440, "8時間30分"),
    "エ": (lambda s, e: mod(e - s + 1440, 1440), "9時間30分"),
    "オ": (lambda s, e: mod(s - e + 1440, 1440), "15時間30分"),
}
CASES = [(9, 0, 17, 45), (21, 50, 6, 20), (0, 0, 23, 59), (23, 59, 0, 0), (0, 1, 0, 0), (12, 0, 12, 1), (22, 0, 2, 0)]
correct, notes = [], {}
for m, (a, bstr) in OPTIONS.items():
    got = [work(a, *c) for c in CASES]
    e = [ref(*c) for c in CASES]
    ok_a = got == e
    ok_b = work(a, 21, 50, 6, 20) == bstr
    notes[m] = f"a の結果 {got}（期待 {e}）a正={ok_a}；(21,50,6,20)→{work(a,21,50,6,20)}、選択肢b「{bstr}」一致={ok_b}"
    if ok_a and ok_b: correct.append(m)
report(correct, notes)
