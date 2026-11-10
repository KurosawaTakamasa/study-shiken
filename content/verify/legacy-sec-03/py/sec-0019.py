"""
sec-0019：インシデントの第一報（受験者の立場で解いた検証用プログラム）

問題の要約：
  図1のルール（1. 発見から30分以内に電話で第一報、2. 分からないことは「確認中」でよい、
  3. 窓口の指示があるまで関係者以外に伝えない）に対して、表1の Gさんの行動 (一)〜(四) のうち
  違反しているものだけを全て挙げた組合せを選ぶ。

確かめ方：
  表1の各行動を Python のデータ（辞書）に書き写し、ルールごとの判定関数で「違反か」を調べる。
  違反した項番の集合を求め、解答群（ア〜カ）の各組合せと一致するかを全選択肢について比べる。
"""
from pseudo import report

FOUND = 14 * 60  # 気付いた時刻 14:00（分に直す）。本文「ある日の14時に……気付いた」

# 表1 を書き写したもの。判定に必要な事実だけを項目にする
ACTIONS = {
    # (一) 第一報の前に、営業部の全員が参加するチャットで誤送信を知らせた
    "(一)": {"told_outsiders_before_instruction": True},
    # (二) 第一報で日時・送信先・ファイル名を伝え、件数は「確認中」と伝えた（ルール2で許される）
    "(二)": {"first_report_minute": None, "said_checking_for_unknown": True},
    # (三) 件数を数えてから報告しようとして、第一報が16時になった
    "(三)": {"first_report_minute": 16 * 60},
    # (四) 窓口の指示を受けて、送信先に削除を依頼した（指示があった後なのでルール3に反しない）
    "(四)": {"told_outsiders_before_instruction": False},
}

def violates(a):
    """行動 a がルール1〜3のどれかに違反していれば True を返す"""
    # ルール1：発見から30分以内に第一報
    t = a.get("first_report_minute")
    if t is not None and t - FOUND > 30:
        return True
    # ルール2：分からないことは「確認中」と伝えてよい → 確認中と伝えたこと自体は違反ではない
    # ルール3：窓口から指示があるまで関係者以外に伝えない。
    #   営業部の全員は、誤送信の関係者（窓口・送信先）ではないので「関係者以外」とみなす
    if a.get("told_outsiders_before_instruction"):
        return True
    return False

violated = {k for k, a in ACTIONS.items() if violates(a)}
print("違反した項番：", sorted(violated))

# --- レビューで追加：解釈を変えたときに答えが変わるかの確認（report には使わない） ---
# もし「営業部の全員」も関係者に含めると解釈すると、(一) はルール3の違反にならず、
# 違反は {(三)} だけになって、別の選択肢（オ）が一致してしまう。
# 「関係者」の範囲は本文で定義されていないので、この解釈の差を ambiguities に残す。
alt = {k for k, a in ACTIONS.items() if k != "(一)" and violates(a)}
print("（別の解釈：営業部全員を関係者とみなす）違反した項番：", sorted(alt))
# 境界の確認：第一報がちょうど30分後（14:30）なら違反ではなく、31分後なら違反になる
print("14:30 の第一報は違反か：", violates({"first_report_minute": FOUND + 30}),
      "／14:31 は：", violates({"first_report_minute": FOUND + 31}))

OPTIONS = {
    "ア": {"(一)"}, "イ": {"(一)", "(二)"}, "ウ": {"(一)", "(三)"},
    "エ": {"(二)", "(三)"}, "オ": {"(三)"}, "カ": {"(三)", "(四)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == violated
    missing, extra = violated - s, s - violated
    notes[mark] = "一致" if ok else f"不一致（不足 {sorted(missing)}、余分 {sorted(extra)}）"
    if ok:
        correct.append(mark)
report(correct, notes)
