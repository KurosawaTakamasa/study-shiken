"""
sec-0055（インシデントの対応の記録から求める所要時間と，目標との比較）の確かめ用プログラム。
表2の記録から区間ごとの所要時間を求め，表1の目標と比べて，目標を達成できなかった（事案, 区間）を求めます。
あわせて，誤りの選択肢が，どの誤解（区間の起点の取り違え，日付をまたぐ計算の誤り，重大度の取り違え，
「以内」を「未満」と読む）から来るかを assert で確かめます（トレース表はないので print はしません）。
"""
from datetime import datetime

# 表1：重大度ごとの目標（時間）。検知＝発生から検知まで，封じ込め＝検知から封じ込めまで，復旧＝発生から復旧まで
TARGET = {
    "高": {"検知": 1, "封じ込め": 2, "復旧": 12},
    "中": {"検知": 4, "封じ込め": 8, "復旧": 48},
    "低": {"検知": 24, "封じ込め": 24, "復旧": 120},
}


def t(s):
    return datetime.strptime("2026/" + s, "%Y/%m/%d %H:%M")


# 表2：事案ごとの重大度と，発生・検知・封じ込め・復旧の日時
CASES = {
    "1": ("高", t("11/2 09:00"), t("11/2 10:00"), t("11/2 11:30"), t("11/2 20:30")),
    "2": ("中", t("11/5 21:00"), t("11/6 00:30"), t("11/6 09:00"), t("11/7 20:00")),
    "3": ("高", t("11/10 14:00"), t("11/10 14:50"), t("11/10 16:20"), t("11/11 02:30")),
    "4": ("低", t("11/15 10:00"), t("11/16 08:00"), t("11/17 09:00"), t("11/19 20:00")),
}


def hours(a, b, ignore_date=False):
    if ignore_date:
        # 日付の差を数えずに，時刻の差だけで計算する誤り。
        # 時刻が戻ったとき（例：14:00 → 02:30）だけ「日付が1日変わった」と考えて24時間を足す
        m = b.hour * 60 + b.minute - a.hour * 60 - a.minute
        return (m if m >= 0 else m + 24 * 60) / 60
    return (b - a).total_seconds() / 3600


def failures(recover_from="発生", contain_from="検知", ignore_date=False, sev_map=None, strict=False):
    out = []
    for no, (sev, occ, det, con, rec) in CASES.items():
        sev = (sev_map or {}).get(sev, sev)
        start = {"発生": occ, "検知": det}
        spans = {
            "検知": hours(occ, det, ignore_date),
            "封じ込め": hours(start[contain_from], con, ignore_date),
            "復旧": hours(start[recover_from], rec, ignore_date),
        }
        for k in ("検知", "封じ込め", "復旧"):
            limit = TARGET[sev][k]
            bad = spans[k] >= limit if strict else spans[k] > limit
            if bad:
                out.append(f"事案{no}の{k}")
    return "，".join(out)


CORRECT = failures()
CHOICES = {
    "ア": "事案2の封じ込め，事案4の封じ込め",
    "イ": "事案2の封じ込め，事案3の復旧",
    "ウ": "事案3の復旧，事案4の封じ込め",
    "エ": "事案1の封じ込め，事案2の封じ込め，事案3の封じ込め，事案3の復旧，事案4の封じ込め",
    "オ": "事案1の検知，事案2の封じ込め，事案3の復旧，事案4の封じ込め",
    "カ": "事案2の封じ込め，事案3の復旧，事案4の封じ込め",
}
assert CORRECT == CHOICES["カ"]
assert failures(recover_from="検知") == CHOICES["ア"]
assert failures(ignore_date=True) == CHOICES["イ"]
assert failures(sev_map={"中": "低"}) == CHOICES["ウ"]
assert failures(contain_from="発生") == CHOICES["エ"]
assert failures(strict=True) == CHOICES["オ"]
assert [c for c, v in CHOICES.items() if v == CORRECT] == ["カ"]
