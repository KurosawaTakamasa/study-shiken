"""
sec-0014：私物スマートフォンの業務利用（BYOD のルール違反の組合せを選ぶ）

■ 問題の要約
  図1のBYOD端末の利用ルール（1〜4）と、表1のヒアリング結果(一)〜(五)を照らし合わせ、
  ルールに「違反しているものだけを全て」挙げた組合せを選ぶ。

■ 確かめ方
  ルールを判定関数にし、表1の各行を事実のデータに書き写して、違反の集合を計算する。
  解答群の6つの組合せのうち、違反の集合と完全に一致するものを選ぶ。
"""
from pseudo import report

# ---- 図1 のルール ----
# 1. MDMアプリを導入し、情報システム部に登録する
def r1(f):
    return f.get("business_use", False) and not f.get("mdm_installed", True)

# 2. 6桁以上のパスコードによる画面ロックを設定する
def r2(f):
    return "passcode_digits" in f and f["passcode_digits"] < 6

# 3. 業務データは業務用領域だけに保存し、私用の領域やアプリに保存しない
def r3(f):
    return f.get("business_data_in_private", False)

# 4. 紛失した場合は直ちに情報システム部に連絡する
def r4(f):
    return f.get("lost", False) and f.get("report_delay_days", 0) > 0

RULES = {"ルール1": r1, "ルール2": r2, "ルール3": r3, "ルール4": r4}

# ---- 表1 ----
FACTS = {
    # (一) 業務用領域のメールの添付ファイルを私用のクラウドストレージアプリに保存
    "一": {"business_data_in_private": True},
    # (二) 指紋認証と6桁のパスコード → 6桁以上を満たす（指紋の追加は禁止されていない）
    "二": {"passcode_digits": 6},
    # (三) 新しい端末にMDMアプリを導入せずに業務用メールを設定
    "三": {"business_use": True, "mdm_installed": False},
    # (四) 紛失したが2日後まで連絡しなかった
    "四": {"lost": True, "report_delay_days": 2},
    # (五) 業務用領域のチャットアプリで日程調整 → 業務用領域の中での利用で問題なし
    "五": {"business_data_in_private": False},
}

violations = {k for k, f in FACTS.items() if any(r(f) for r in RULES.values())}
print("違反と判定した項目：", sorted(violations))
for k, f in FACTS.items():
    print(k, [n for n, r in RULES.items() if r(f)])

OPTIONS = {
    "ア": {"一", "二", "三"},
    "イ": {"一", "三"},
    "ウ": {"一", "三", "四"},
    "エ": {"一", "四"},
    "オ": {"三", "四"},
    "カ": {"三", "四", "五"},
}

correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == violations
    notes[mark] = ("違反の集合と一致" if ok else
                   f"不一致：違反でないものを含む {sorted(s - violations)}／違反なのに欠けている {sorted(violations - s)}")
    if ok:
        correct.append(mark)
report(correct, notes)
