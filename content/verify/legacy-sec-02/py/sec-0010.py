"""
sec-0010：業務委託先の管理（違反している項目の組合せを選ぶ）

■ 問題の要約
  A社はコールセンター業務をB社に委託している。図1の契約条項（3つ）と、
  監査で確認した表1の(一)〜(四)を照らし合わせ、条項に「違反しているものだけを全て」挙げた組合せを選ぶ。

■ 確かめ方
  図1の条項を「何をしたら違反か」という判定関数にし、表1の各行を事実のデータ（辞書）に書き写す。
  各行が違反かどうかを関数で判定して違反の集合を作り、解答群の組合せ（6つ）と完全に一致するものを選ぶ。
  「だけを全て」なので、部分集合や余分な項目を含む組合せは誤りになる。
"""
from pseudo import report

# ---- 図1 の条項を判定関数にする ----
# 条項1「再委託する場合，事前にA社の書面による承認を得なければならない」
def violates_clause1(f):
    return f.get("subcontract", False) and not f.get("written_approval", False)

# 条項2「顧客情報を委託業務以外の目的に利用してはならない」
def violates_clause2(f):
    return f.get("use_outside_purpose", False)

# 条項3「委託業務が終了したときは，顧客情報を速やかに削除し，書面で報告」
def violates_clause3(f):
    return f.get("contract_ended", False) and f.get("data_retained", False)

CLAUSES = {"条項1": violates_clause1, "条項2": violates_clause2, "条項3": violates_clause3}

# ---- 表1 の各行を事実として書き写す ----
FACTS = {
    # (一) 書面による承認を得たうえで D社に再委託 → 条項1を守っている
    "一": {"subcontract": True, "written_approval": True},
    # (二) A社に連絡せずに E社に再委託 → 承認なしの再委託
    "二": {"subcontract": True, "written_approval": False},
    # (三) 昨年終了した委託業務の顧客情報を削除せずに保管 → 終了後も削除していない
    "三": {"contract_ended": True, "data_retained": True},
    # (四) 取り決めた手順どおり対応記録を毎日A社に送付 → 違反に当たる事実なし
    "四": {},
}

violations = {k for k, f in FACTS.items() if any(c(f) for c in CLAUSES.values())}
print("違反と判定した項目：", sorted(violations))
for k, f in FACTS.items():
    print(k, [name for name, c in CLAUSES.items() if c(f)])

# ---- 解答群（grid の並び順にア〜カ）----
OPTIONS = {
    "ア": {"一", "二"},
    "イ": {"一", "二", "三"},
    "ウ": {"二", "三"},
    "エ": {"二", "三", "四"},
    "オ": {"二", "四"},
    "カ": {"三", "四"},
}

correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == violations
    extra, missing = s - violations, violations - s
    notes[mark] = ("違反の集合と一致" if ok else
                   f"不一致：違反でないものを含む {sorted(extra)}／違反なのに欠けている {sorted(missing)}")
    if ok:
        correct.append(mark)
# ---- レビューで追加：読み方を変えても答えが変わらないかの確認 ----
# (三)は「別の委託業務」の話なので，条項3が及ばないと読んだ場合の違反の集合 {二} はどの選択肢とも一致しない。
# つまり，答えが1つに決まるのは(三)を違反と読む場合だけで，出題者の意図もそちらと考えられる。
alt = {"二"}
print("(三)を違反と読まない場合に一致する選択肢：", [m for m, s in OPTIONS.items() if s == alt])
notes["レビュー"] = "(三)を違反としない読み方では一致する選択肢が0個になる（答えが1つに決まるのは(三)を違反とする読み方）"
report(correct, notes)
