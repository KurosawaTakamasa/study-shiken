"""
sec-0069（情報資産のリスクの評価と，受容の基準に照らした対応の優先順位）の確かめ用プログラム。
表1（資産の価値）・表2（リスクの一覧）・表3（対策の実施状況）と図1のルールを Python に書き直し，
2026年12月1日を基準日として「対応するリスクを優先順位の高い順に並べたもの」を求めて，
解答群のうち正解の「ア」だけが一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落とし（個人情報の例外を見落とす，完了していない対策を反映する，
反映済みの対策をもう一度引く，同じリスク値のときの決まりを使わず項番の順に並べる）から出る並びであることも確かめます。
（トレース表はないので，何も print しません）
"""

from datetime import date

# 表1：資産（機密性，完全性，可用性，個人情報を含むか）
ASSETS = {
    "公開Webサーバ": (1, 2, 2, False),
    "顧客管理サーバ": (3, 3, 2, True),
    "設計図面ファイルサーバ": (3, 2, 2, False),
    "営業用ノートPC": (2, 1, 1, True),
    "勤怠管理システム": (2, 2, 1, True),
}

# 表2：リスク（項番：資産，脅威の点数，脆弱性の点数）。2026年10月1日時点
RISKS = {
    1: ("公開Webサーバ", 3, 2),
    2: ("顧客管理サーバ", 2, 2),
    3: ("顧客管理サーバ", 1, 2),
    4: ("設計図面ファイルサーバ", 3, 2),
    5: ("設計図面ファイルサーバ", 2, 1),
    6: ("営業用ノートPC", 3, 2),
    7: ("勤怠管理システム", 1, 2),
}

# 表3：対策（対象のリスクの項番，完了した日。完了していないものは None）
MEASURES = [
    (2, date(2026, 9, 10)),  # 10月1日以前に完了：表2に反映済み
    (6, date(2026, 10, 31)),
    (4, date(2026, 11, 20)),
    (1, None),  # 2026年12月15日に完了の予定（基準日の時点では完了していない）
    (7, None),  # 2027年1月に完了の予定
]

ASSESSED = date(2026, 10, 1)  # 表2の点数の時点
BASE = date(2026, 12, 1)  # 見直しの基準日


def plan(no_pi_exception=False, count_planned=False, double_subtract=False, tie_by_item=False):
    """対応するリスクの項番を，優先順位の高い順に並べて返す。引数は読み落としを再現するためのもの"""
    result = []
    for no, (asset, threat, vuln) in RISKS.items():
        c, i, a, has_pi = ASSETS[asset]
        value = max(c, i, a)
        for target, done in MEASURES:
            if target != no:
                continue
            if done is None:
                counted = count_planned
            elif done <= ASSESSED:
                counted = double_subtract
            else:
                counted = done <= BASE
            if counted:
                vuln = max(1, vuln - 1)
        risk = value * threat * vuln
        threshold = 6 if (has_pi and not no_pi_exception) else 9
        if risk >= threshold:
            result.append((no, risk, value, vuln))
    if tie_by_item:
        result.sort(key=lambda t: (-t[1], t[0]))
    else:
        result.sort(key=lambda t: (-t[1], -t[2], -t[3], t[0]))
    return [t[0] for t in result]


CHOICES = {
    "ア": [2, 1, 4, 3, 6],
    "イ": [2, 1, 4],
    "ウ": [2, 4, 3, 6],
    "エ": [1, 4, 3, 2, 6],
    "オ": [1, 2, 4, 3, 6],
}
answer = plan()
assert [k for k, v in CHOICES.items() if v == answer] == ["ア"]
assert plan(no_pi_exception=True) == CHOICES["イ"]  # 個人情報を含む資産の例外（6以上で対応）を見落とした
assert plan(count_planned=True) == CHOICES["ウ"]  # 完了していない対策（予定）も点数に反映した
assert plan(double_subtract=True) == CHOICES["エ"]  # 10月1日以前に完了した対策を，もう一度引いた
assert plan(tie_by_item=True) == CHOICES["オ"]  # リスク値が同じときに，資産の価値を比べずに項番の順に並べた
