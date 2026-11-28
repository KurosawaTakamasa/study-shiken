"""
sec-0013：脆弱性への対応の優先度（受験者の立場で解いた検証用プログラム）

■ 問題の要約
  図1の基準（CVSS基本値9.0以上，又は「インターネットから接続できる」かつ「攻撃コード公開」なら「高」）
  で，表1の(一)～(五)のうち優先度が「高」になるものだけを全て挙げた組合せを選ぶ。

■ 確かめ方
  表1をデータに書き写し，基準を関数 is_high にして判定する。
  「9.0以上」は 9.0 を含む（境界の(五)が 9.0 ちょうど）。
"""
from pseudo import report

# 表1　収集した脆弱性情報（存在するシステムがインターネットに公開されているかを bool にした）
TABLE1 = {
    "(一)": {"cvss": 9.8, "internet": False, "exploit": False},  # 社内ネットワークだけで利用する人事システム／公開されていない
    "(二)": {"cvss": 7.5, "internet": True, "exploit": True},    # インターネットに公開している配送状況照会サイト／公開されている
    "(三)": {"cvss": 8.1, "internet": True, "exploit": False},   # インターネットに公開している会社案内サイト／公開されていない
    "(四)": {"cvss": 6.5, "internet": False, "exploit": True},   # 社内ネットワークだけで利用するファイルサーバ／公開されている
    "(五)": {"cvss": 9.0, "internet": True, "exploit": False},   # インターネットに公開している取引先向けポータル／公開されていない
}


def is_high(v):
    """図1：次のいずれかに該当すれば「高」。
       ・CVSSの基本値が9.0以上である
       ・インターネットから接続できるシステムに存在し，かつ，攻撃コードが公開されている"""
    return v["cvss"] >= 9.0 or (v["internet"] and v["exploit"])


high = set()
for no, v in TABLE1.items():
    if is_high(v):
        high.add(no)
    print(no, v, "→", "高" if is_high(v) else "中")

OPTIONS = {
    "ア": {"(一)", "(二)"},
    "イ": {"(一)", "(二)", "(三)", "(五)"},
    "ウ": {"(一)", "(二)", "(五)"},
    "エ": {"(一)", "(五)"},
    "オ": {"(二)", "(三)", "(四)"},
    "カ": {"(二)", "(四)"},
}

correct, notes = [], {}
for mark, s in OPTIONS.items():
    extra, missing = sorted(s - high), sorted(high - s)
    ok = not extra and not missing
    notes[mark] = f"{sorted(s)}：" + ("「高」の集合と一致" if ok else f"「中」なのに挙げた {extra}／挙げ漏れ {missing}")
    if ok:
        correct.append(mark)

# ---- レビューで追加：境界の確認 ----
# 「9.0以上」を誤って「9.0より大きい」と読むと(五)が落ち，集合は {(一),(二)} ＝ アになる。
# (五)の 9.0 ちょうどが，ア と ウ を分ける境界の値であることを示す。
wrong_high = {no for no, v in TABLE1.items() if v["cvss"] > 9.0 or (v["internet"] and v["exploit"])}
print("「より大きい」と誤読した場合に一致する選択肢：", [m for m, s in OPTIONS.items() if s == wrong_high])
report(correct, notes)
