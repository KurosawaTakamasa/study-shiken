"""
sec-0036：盗聴されると会員のパスワードが平文で読み取られる区間を判定する。
根拠：図1・表1・注記・本文（以前のログイン画面はパスワードを URL のクエリ文字列に入れる）。
"""
from pseudo import report

# パスワードの載り方：現在の画面→リクエストの本文、以前の画面→URLのクエリ文字列（両方とも今も使える）
PASSWORD_IN = {"body", "url"}

# 区間ごとに「流れる情報」と「暗号化されるか」（表1・図1）
SECTIONS = {
    "(一)": {"carries": {"body", "url"}, "encrypted": True},   # ブラウザ－LB：TLS（注記：URLも本文も暗号化）
    "(二)": {"carries": {"body", "url"}, "encrypted": False},  # LB－Web：復号したリクエストをそのまま転送
    "(三)": {"carries": {"hash"}, "encrypted": False},         # Web－DB：会員IDとハッシュ値だけ（パスワードは送らない）
    "(四)": {"carries": {"url"}, "encrypted": False},          # Web－ログ収集：URL（クエリ文字列含む）とステータス。本文は含めない
    "(五)": {"carries": {"ip", "time"}, "encrypted": False},   # LB－監視：送信元IPと応答時間
}

def leaks(sec):
    s = SECTIONS[sec]
    return (not s["encrypted"]) and bool(s["carries"] & PASSWORD_IN)

answer_set = {k for k in SECTIONS if leaks(k)}

# 読み方の違い：以前のログイン画面が使われないと考えた場合（本文は「現在も利用できる」と明記）
alt = {k for k in SECTIONS if not SECTIONS[k]["encrypted"] and "body" in SECTIONS[k]["carries"]}

OPTIONS = {
    "ア": {"(二)"},
    "イ": {"(二)", "(三)"},
    "ウ": {"(二)", "(三)", "(五)"},
    "エ": {"(二)", "(四)"},
    "オ": {"(二)", "(四)", "(五)"},
    "カ": {"(一)", "(二)", "(四)"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    ok = s == answer_set
    notes[m] = f"{sorted(s)}：{'一致' if ok else '判定結果 ' + str(sorted(answer_set)) + ' と不一致'}"
    if ok:
        correct.append(m)
print("判定結果", sorted(answer_set), "／以前の画面を無視した場合", sorted(alt))
report(correct, notes)
