# sec-0059：セッション固定攻撃（ログインの前後で同じセッションID）
# 表1・図1・図2を書き写し，各選択肢の「理由」が成り立つか，「対策」で攻撃が止まるかを模擬する。
from pseudo import report

def simulate(regenerate_on_login=False, longer_id=False, invalidate_on_logout=False, no_member_in_cookie=False):
    sessions = {}  # サーバ側：セッションID → 会員（図1：結び付きはサーバだけに記録）
    # 図2(1)：M が画面1で X を発行させる
    X = "X"; sessions[X] = None
    # 図2(2)(3)：U が sid=X のリンクを踏むと，画面1が X を受け入れ Cookie に保存（表1 画面1）
    u_cookie = X
    # U がログイン（表1 画面2：今のセッションIDに会員を結び付け，IDは変えない）
    if regenerate_on_login:
        new = "Y"; sessions[new] = "U"; del sessions[u_cookie]; u_cookie = new
    else:
        sessions[u_cookie] = "U"
    # 図2(4)：M が X で画面3（表1 画面3：結び付いていれば表示）。U はログアウトしていない
    return sessions.get(X) == "U"

facts = {
    "eavesdrop": False,   # 図1：全画面HTTPS。そもそも X は M 自身が発行させたもので盗み見る必要がない
    "guess": False,       # 図1：128ビット乱数。M は X を自分で発行させたので推測不要
    "logout": False,      # 図2：U はログアウトしていない（ログアウト時の無効化は図1で既に行う）
    "same_id": True,      # 表1 画面2：「セッションIDは変えない」
    "member_cookie": False,  # 図1：Cookie にはセッションIDだけ
}
base = simulate()
OPTIONS = {
    "ア": ("eavesdrop", {}),   # 対策の HTTPS は既に実施済み → 変化なし
    "イ": ("guess", {"longer_id": True}),
    "ウ": ("logout", {"invalidate_on_logout": True}),
    "エ": ("same_id", {"regenerate_on_login": True}),
    "オ": ("member_cookie", {"no_member_in_cookie": True}),
}
correct, notes = [], {}
for mark, (fact, fix) in OPTIONS.items():
    reason_ok = facts[fact]
    blocked = not simulate(**fix)
    ok = reason_ok and blocked
    notes[mark] = f"対策なしで攻撃成立={base}，理由が事実に合う={reason_ok}，対策後に攻撃が防げる={blocked}"
    if ok: correct.append(mark)
report(correct, notes)
