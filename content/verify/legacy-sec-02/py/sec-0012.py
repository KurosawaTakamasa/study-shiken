"""
sec-0012：ログの時刻同期（最も適切な対策を選ぶ）

■ 問題の要約
  WebサーバとDBサーバのログの時刻がずれていた（DBサーバの時計が約3分遅れ）ため、
  二つの記録の前後関係を判断できなかった。「同様の調査を確実に行えるようにする」対策を選ぶ。

■ 確かめ方
  問題文の事実をデータにし、「調査できなかった原因（＝サーバ間の時刻のずれ）を取り除くか」を
  判定関数で調べる。さらに、表1の時刻を実際に補正して、時刻がそろえば前後関係が判断できることも計算で示す。
"""
from pseudo import report

# ---- 問題文の事実 ----
# 表1：Webサーバ 10:05:12 アクセス／DBサーバ 10:02:47 更新
def sec(h, m, s):
    return h * 3600 + m * 60 + s

web_access = sec(10, 5, 12)
db_update_logged = sec(10, 2, 47)
DB_CLOCK_DELAY = 3 * 60     # 「DBサーバの時計が約3分遅れていた」

# 記録のままだと DB更新がアクセスより前に見える → 関係を判断できない（問題文のとおり）
print("記録のまま：DB更新がアクセスより前か", db_update_logged < web_access)
# 時刻を補正すると（遅れの分を足す）アクセスの後になる
db_update_true = db_update_logged + DB_CLOCK_DELAY
print("補正後：DB更新はアクセスの後か", db_update_true > web_access, "差(秒)", db_update_true - web_access)

# 調査が失敗した根本原因（問題文「DBサーバのログの時刻が…前になっていた」「時計が約3分遅れていた」）
ROOT_CAUSE = "サーバ間の時刻のずれ"

# ---- 各選択肢が何に効く対策かを書き写す ----
OPTIONS = {
    "ア": {"text": "ログを閲覧できる者を限定", "addresses": "ログの機密性・不正閲覧", "sync_clock": False},
    "イ": {"text": "ログに利用者IDを追加", "addresses": "操作者の特定", "sync_clock": False},
    "ウ": {"text": "書換えのできない媒体に保存", "addresses": "ログの改ざん防止", "sync_clock": False},
    "エ": {"text": "保存期間を延長", "addresses": "古いログの消失", "sync_clock": False},
    "オ": {"text": "全サーバの時刻を同一のNTPサーバと同期", "addresses": "サーバ間の時刻のずれ", "sync_clock": True},
}

def fixes_root_cause(opt):
    return opt["addresses"] == ROOT_CAUSE

# オの効果を数値でも確かめる：同期後は遅れが0になり、記録の時刻だけで前後関係が正しく分かる
def logged_order_correct(delay):
    logged = db_update_true - delay
    return logged > web_access

correct, notes = [], {}
for mark, opt in OPTIONS.items():
    # レビューで変更：特定の選択肢だけを特別扱いせず，全選択肢を同じ計算で判定する。
    # 対策のあとに残る時計のずれ（同期するなら0，しないなら3分のまま）で，記録の時刻から前後関係が正しく分かるか。
    remaining_delay = 0 if opt["sync_clock"] else DB_CLOCK_DELAY
    ok = fixes_root_cause(opt) and logged_order_correct(remaining_delay)
    if ok:
        notes[mark] = f"{opt['text']}：時刻のずれを0にでき，記録のまま前後関係が正しく判断できる → 適切"
    else:
        notes[mark] = f"{opt['text']}：効くのは「{opt['addresses']}」で，時刻のずれ（{remaining_delay}秒）が残り前後関係が逆に見える → 不適切"
    if ok:
        correct.append(mark)
report(correct, notes)
