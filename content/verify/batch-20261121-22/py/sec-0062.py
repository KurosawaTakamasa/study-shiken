# sec-0062：図1のパスキーのログイン（3）の条件を関数にし、表1の各事象で第三者が
# 「パスキーによる方式で」ログインできるかを判定する。
from pseudo import report

# 第三者が持てるもの：端末（秘密鍵入り）、端末のロック解除手段、公開鍵、パスワード、偽サイトでの会員の操作
EVENTS = {
    "(一)": dict(device=False, unlock=False, pubkeys=True, password=False, phishing=False),  # 公開鍵の一覧の漏えい
    "(二)": dict(device=False, unlock=False, pubkeys=False, password=False, phishing=True),  # 偽サイトで署名を中継
    "(三)": dict(device=True, unlock=True, pubkeys=False, password=False, phishing=False),   # 端末＋暗証番号のメモ
    "(四)": dict(device=True, unlock=False, pubkeys=False, password=False, phishing=False),  # 端末だけ（解除できない）
    "(五)": dict(device=False, unlock=False, pubkeys=False, password=True, phishing=False),  # パスワードの漏えい
}
SITE = "member.example"

def server_accepts(sig):  # 図1 ログイン（3）：秘密鍵による正しい署名、ドメイン名が会員サイト、乱数が今回のもの
    return sig is not None and sig["by_private_key"] and sig["domain"] == SITE and sig["nonce_fresh"]

def passkey_login(ev):
    # 端末で署名を作れるのは、端末を持ち、本人確認（指紋又は暗証番号）を通れるときだけ（ログイン（2））
    if ev["device"] and ev["unlock"]:
        sig = {"by_private_key": True, "domain": SITE, "nonce_fresh": True}
        return server_accepts(sig)
    if ev["phishing"]:
        # 端末は実際に接続している偽サイトのドメイン名を入れて署名する（書き換えられない）
        sig = {"by_private_key": True, "domain": "member-example.fake", "nonce_fresh": True}
        return server_accepts(sig)
    # 公開鍵では署名を作れない。パスワードはパスワード方式でしか使えない
    return server_accepts(None)

can = sorted(k for k, ev in EVENTS.items() if passkey_login(ev))
OPTIONS = {"ア": ["(三)"], "イ": ["(一)", "(三)"], "ウ": ["(二)", "(三)"], "エ": ["(三)", "(四)"],
           "オ": ["(三)", "(五)"], "カ": ["(一)", "(二)", "(三)", "(五)"]}
correct, notes = [], {}
for mark, sel in OPTIONS.items():
    ok = sorted(sel) == can
    notes[mark] = f"選択肢 {sel}、判定でログインできる事象 {can}：" + ("一致" if ok else "不一致")
    if ok: correct.append(mark)
report(correct, notes)
