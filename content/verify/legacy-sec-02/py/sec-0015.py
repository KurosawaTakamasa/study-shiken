"""
sec-0015：電子メールの誤送信対策（受験者の立場で解いた検証用プログラム）

■ 問題の要約
  表1の誤送信(一)～(三)のそれぞれに，表2の機能 P・Q・R のうち再発防止に最も有効なものを当てはめる。

■ 確かめ方
  各誤送信の「原因」と，各機能が「直接防げる原因」をデータにし，
  機能 X が誤送信 Y の原因を直接防げるかを関数 prevents で判定する。
  選択肢の3つの割当てがすべて「直接防げる」になるものを，条件を満たすとする。
"""
from pseudo import report

# 表1　誤送信の原因（問題文の記述から読み取ったもの）
CAUSE = {
    "(一)": "宛先の選び間違い",                       # 表示された候補から同じ姓の別の取引先担当者を選んだ
    "(二)": "一斉送信でTOを使いアドレスが漏れた",       # 全員のメールアドレスをTOに入力した
    "(三)": "送信直後に誤りに気付いたが取り消せない",   # 別の顧客向けファイルを添付，送信直後に気付いた
}

# 表2　各機能が直接防げる原因
PREVENTS = {
    "P": {"宛先の選び間違い"},                       # 送信先の一覧を表示し，宛先ごとにチェックを付けさせる
    "Q": {"一斉送信でTOを使いアドレスが漏れた"},      # 社外の宛先が一定数以上なら自動的にBCCに移す
    "R": {"送信直後に誤りに気付いたが取り消せない"},  # 5分間保留し，その間は取り消せる
}
# 補足：P は宛先の確認であり添付ファイルの確認ではないので(三)には効かない。
#       Q は TO/CC を BCC に移すだけで，宛先の選び間違いや添付の誤りは防げない。
#       R は(一)にも気付けば効くが，(一)は送信前に宛先を確認させる P のほうが直接的。


def prevents(func, incident):
    return CAUSE[incident] in PREVENTS[func]


OPTIONS = {
    "ア": ("P", "Q", "R"),
    "イ": ("P", "R", "Q"),
    "ウ": ("Q", "P", "R"),
    "エ": ("Q", "R", "P"),
    "オ": ("R", "Q", "P"),
}

correct, notes = [], {}
for mark, funcs in OPTIONS.items():
    results = {inc: prevents(f, inc) for inc, f in zip(("(一)", "(二)", "(三)"), funcs)}
    ok = all(results.values())
    bad = [k for k, v in results.items() if not v]
    notes[mark] = f"{funcs}：" + ("3件とも原因を直接防げる" if ok else f"防げない誤送信 {bad}")
    if ok:
        correct.append(mark)

# ---- レビューで追加：R が(一)にも効くと広く読んだ場合 ----
# R（5分の保留）は，送信後に宛先の誤りに気付けば(一)にも効く。そう読んでも答えが変わらないかを確かめる。
PREVENTS_WIDE = {k: set(v) for k, v in PREVENTS.items()}
PREVENTS_WIDE["R"].add("宛先の選び間違い")
wide = [m for m, fs in OPTIONS.items()
        if all(CAUSE[i] in PREVENTS_WIDE[f] for i, f in zip(("(一)", "(二)", "(三)"), fs))]
print("R を広く読んだ場合に条件を満たす選択肢：", wide)
notes["レビュー"] = f"R が(一)にも効くと読んでも条件を満たすのは {wide}（(三)に P は効かないため オ は落ちる）"
report(correct, notes)
