# sec-0015 の検証：事象ごとに「いつ誤りに気付くか」「何が誤りか」をデータにし，各機能が防げるかを判定する。
events = {
    # 誤りの種類, 送信後に気付くまでの分（気付かない・翌日なら大きな値）
    "(一)": {"kind": "宛先の選択", "noticed_after_min": 24 * 60},
    "(二)": {"kind": "TOで一斉送信", "noticed_after_min": None},
    "(三)": {"kind": "添付ファイル", "noticed_after_min": 0},  # 送信直後に気付いた
}
def effective(func, e):
    if func == "P":  # 宛先ごとの確認：宛先の選び間違いに送信前に気付ける
        return e["kind"] == "宛先の選択"
    if func == "Q":  # 社外宛先が多いとBCCへ移す
        return e["kind"] == "TOで一斉送信"
    if func == "R":  # 5分以内に気付けば取り消せる
        n = e["noticed_after_min"]
        return n is not None and n <= 5
ans = tuple([f for f in "PQR" if effective(f, events[k])] for k in events)
print(ans)
assert all(len(a) == 1 for a in ans)  # どの事象にも有効な機能が1つだけ
ans = tuple(a[0] for a in ans)
choices = {"ア": ("P", "Q", "R"), "イ": ("P", "R", "Q"), "ウ": ("Q", "P", "R"), "エ": ("Q", "R", "P"), "オ": ("R", "Q", "P")}
hit = [c for c, v in choices.items() if v == ans]
print(hit); assert hit == ["ア"]
