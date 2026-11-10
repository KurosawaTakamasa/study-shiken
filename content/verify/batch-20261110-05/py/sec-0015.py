"""sec-0015：電子メールの誤送信対策。(一)〜(三)それぞれに最も有効な機能 P・Q・R を選ぶ。"""
from pseudo import report

MARKS = "アイウエオ"
# 表1 の誤送信を、原因の特徴で書き写す
INCIDENTS = {
    # 候補から別人を選んだ。送信後も気付かず翌日に発覚 → 送信前に宛先を確かめさせる必要。送信後に気付かないので取消し猶予は効かない
    "一": dict(cause="宛先の選び間違い", noticed_after_send=False, multi_recipients_in_to=False),
    # 複数取引先を全員TOに入れ、受信者どうしにアドレスが分かった → BCC化が直接の対策
    "二": dict(cause="TOに複数社外アドレス", noticed_after_send=None, multi_recipients_in_to=True),
    # 送信直後に添付ファイルの誤りに気付いたが取り消せなかった → 送信保留・取消しが有効
    "三": dict(cause="添付ファイルの誤り", noticed_after_send=True, multi_recipients_in_to=False),
}

# 表2 の機能が各誤送信を防げるかの判定
def effective(func, inc):
    if func == "P":   # 送信先の一覧を表示し宛先ごとにチェック → 宛先の誤りに気付く機会。添付の誤りやTO/BCCの区別は対象外
        return inc["cause"] == "宛先の選び間違い"
    if func == "Q":   # 社外の宛先が一定数以上TO/CCにあればBCCに移す
        return inc["multi_recipients_in_to"]
    if func == "R":   # 送信後5分保留・取消し可 → 送信後すぐに気付いた場合だけ有効
        return inc["noticed_after_send"] is True
    raise ValueError(func)

best = {k: [f for f in "PQR" if effective(f, v)] for k, v in INCIDENTS.items()}
assert all(len(v) == 1 for v in best.values()), best
answer = tuple(best[k][0] for k in ["一", "二", "三"])

OPTIONS = [("P", "Q", "R"), ("P", "R", "Q"), ("Q", "P", "R"), ("Q", "R", "P"), ("R", "Q", "P")]
correct, notes = [], {}
for mark, opt in zip(MARKS, OPTIONS):
    ok = opt == answer
    bad = [f"({k}){f}は無効" for k, f in zip(["一", "二", "三"], opt) if not effective(f, INCIDENTS[k])]
    notes[mark] = f"選択肢 {opt} / 有効な機能 {answer} → {'一致' if ok else '不一致：' + '，'.join(bad)}"
    if ok:
        correct.append(mark)
report(correct, notes)
