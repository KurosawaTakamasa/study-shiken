"""
alg-0077：剰余を使った曜日の計算（受験者の立場で解いた検証）

■ 問題の要約
  2026年1月1日は木曜日。weekday(d) は d 日後の曜日を返す。
  names = {"日","月","火","水","木","金","土"}（要素番号は1から）の何番目を返すかが空欄。
■ 確かめ方
  空欄に各選択肢の式を入れ、d = 0〜400 で実行する。正しい曜日は Python の datetime
  （実際のカレンダー）で独立に求めて比べる。番号が 0 や 8 以上になると Array がエラーにするので、
  「範囲の外の番号を使う」誤りもそのまま検出できる。
"""
import datetime
from pseudo import Array, mod, report

NAMES = ["日", "月", "火", "水", "木", "金", "土"]


def weekday(d, idx):                                  # ○文字列型: weekday(整数型: d)
    names = Array(NAMES)                              #   names ← {"日", ..., "土"}
    return names[idx(d)]                              #   return names[{{}}]


def truth(d):
    """実際のカレンダーでの曜日（Python の weekday() は月曜=0 … 日曜=6）"""
    w = (datetime.date(2026, 1, 1) + datetime.timedelta(days=d)).weekday()
    return "月火水木金土日"[w]


assert truth(0) == "木" and truth(3) == "日"   # 問題文の例と一致することを確認

OPTIONS = {
    "ア": lambda d: mod(d + 5, 7),
    "イ": lambda d: mod(d, 7) + 5,
    "ウ": lambda d: mod(d + 4, 7),
    "エ": lambda d: mod(d + 4, 7) + 1,
}

correct, notes = [], {}
for mark, idx in OPTIONS.items():
    bad = None
    for d in range(0, 401):
        try:
            got = weekday(d, idx)
        except Exception as e:
            bad = f"d={d} で実行時エラー：{e}"
            break
        if got != truth(d):
            bad = f"d={d} で {got}（正しくは {truth(d)}）"
            break
    ok = bad is None
    try:
        ex = f"weekday(0)={weekday(0, idx)}, weekday(3)={weekday(3, idx)}"
    except Exception as e:
        ex = f"例の時点でエラー：{e}"
    notes[mark] = ex + ("、d=0〜400 で全部一致" if ok else "、" + bad)
    if ok:
        correct.append(mark)
report(correct, notes)
