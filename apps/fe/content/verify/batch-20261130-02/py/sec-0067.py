# sec-0067：アクセス制御の規則（上から順に最初に一致したもの）
from pseudo import report

# 本文：「接続元のIPアドレスが 198.51.100.10 の場合を『社内』，それ以外の場合を『社外』」
INTERNAL_IP = "198.51.100.10"
# 表2
GROUP = {"B": "一般", "C": "管理者", "D": "一般", "E": "管理者"}
# 表3（T04 は登録を取り消した → 「未登録の端末として扱われる」，T03 は私物で未登録）
REGISTERED = {"T01": True, "T02": True, "T03": False, "T04": False, "T05": True, "T06": True}
# 表4
LOGINS = {"(一)": ("B", "T01", "198.51.100.10"), "(二)": ("C", "T02", "203.0.113.25"),
          "(三)": ("D", "T03", "198.51.100.10"), "(四)": ("E", "T05", "198.51.100.10"),
          "(五)": ("B", "T04", "203.0.113.40"), "(六)": ("D", "T06", "192.0.2.77")}
# 表1（順番の小さい方から，最初に一致した規則だけ）
RULES = [
    (lambda g, r, inside: g == "管理者" and not inside, "拒否"),
    (lambda g, r, inside: r and inside, "許可"),
    (lambda g, r, inside: r and not inside, "多要素認証"),
    (lambda g, r, inside: not r, "拒否"),
]

def decide(user, term, ip):
    g, r, inside = GROUP[user], REGISTERED[term], ip == INTERNAL_IP
    for cond, act in RULES:
        if cond(g, r, inside):
            return act
    return "どれにも一致しない"

result = {k: decide(*v) for k, v in LOGINS.items()}
deny = [k for k, v in result.items() if v == "拒否"]
mfa = [k for k, v in result.items() if v == "多要素認証"]

OPTIONS = {"ア": (["(三)", "(五)"], ["(二)", "(六)"]),
           "イ": (["(二)", "(三)"], ["(五)", "(六)"]),
           "ウ": (["(二)", "(三)", "(五)"], ["(六)"]),
           "エ": (["(二)", "(三)", "(四)", "(五)"], ["(六)"])}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = a == deny and b == mfa
    notes[mark] = f"a={a}, b={b} / 判定：拒否 {deny}, 多要素 {mfa}（各ログイン {result}）"
    if ok:
        correct.append(mark)
report(correct, notes)
