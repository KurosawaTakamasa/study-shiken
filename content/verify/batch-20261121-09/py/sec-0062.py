# sec-0062：図1のパスキーのしくみを，署名の検証の条件として Python に書き写し，
# 表1の各事象で「第三者がパスキーでログインできるか」を判定する。
from itertools import combinations
from pseudo import report

SITE = "member.example"


def device_sign(holder_can_unlock, has_private_key, connected_site, nonce):
    # 図1 ログイン(2)：本人確認（指紋又は暗証番号）の後，乱数と「端末が実際に接続しているサイト名」に署名
    if not (has_private_key and holder_can_unlock):
        return None
    return {"nonce": nonce, "site": connected_site, "valid": True}


def server_accept(sig, sent_nonce):
    # 図1 ログイン(3)：署名が正しく，サイト名が会員サイト，乱数が今回送ったもの
    return sig is not None and sig["valid"] and sig["site"] == SITE and sig["nonce"] == sent_nonce


def ev1():   # 公開鍵の一覧の漏えい：公開鍵では署名を作れない（秘密鍵は端末の外に出ない）
    return server_accept(device_sign(True, False, SITE, 1), 1)


def ev2():   # 偽サイト経由：端末は接続先（偽サイト）の名前を入れて署名，偽サイトがそのまま転送
    nonce = 42                                   # 偽サイトが会員サイトから受け取った乱数を中継したとしても
    sig = device_sign(True, True, "member-example.fake", nonce)
    return server_accept(sig, nonce)


def ev3():   # 暗証番号を書いた紙と端末を拾われた：端末を持ち，暗証番号で解除できる
    return server_accept(device_sign(True, True, SITE, 7), 7)


def ev4():   # 画面ロックあり，暗証番号も指紋も使えない
    return server_accept(device_sign(False, True, SITE, 7), 7)


def ev5():   # パスワードの漏えい：パスワードの方式ではログインできるが，パスキーの方式の条件には関係しない
    return server_accept(device_sign(False, False, SITE, 7), 7)


EVENTS = {"(一)": ev1, "(二)": ev2, "(三)": ev3, "(四)": ev4, "(五)": ev5}
got = sorted(k for k, f in EVENTS.items() if f())
OPTIONS = {"ア": ["(一)", "(三)"], "イ": ["(三)"], "ウ": ["(二)", "(三)"], "エ": ["(三)", "(四)"],
           "オ": ["(三)", "(五)"], "カ": ["(一)", "(二)", "(三)", "(五)"]}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = sorted(exp) == got
    notes[mark] = f"選択肢 {exp}，判定でログインできた事象 {got}"
    if ok:
        correct.append(mark)
report(correct, notes)
