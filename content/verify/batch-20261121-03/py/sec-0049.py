# sec-0049：乗っ取られたメールアカウントの復旧。図1の仕様を状態遷移として書き写し，表1の操作を順に適用する
from pseudo import report


class Account:
    """図1の仕様に従うアカウントの状態"""

    def __init__(self, forward_to_attacker):
        # 図2：攻撃者は発見した時点のパスワードを知っており，セッションを一つもっている
        self.password = "old"
        self.attacker_knows = {"old"}
        self.attacker_sessions = 1
        # 図2：自動転送は (四) だけ，宛先は攻撃者
        self.forward_to_attacker = forward_to_attacker

    def change_password(self):
        # 図1：変更前のパスワードではログインできなくなるが，変更前のセッションは切断されない
        # 図2：変更後のパスワードを攻撃者が知ることはない
        self.password = "new"

    def disconnect_all(self):
        # 図1：その時点のセッションを全て切断。パスワードは変わらない
        self.attacker_sessions = 0

    def attacker_login(self):
        # 図1：ログインには ID とパスワード。攻撃者が今のパスワードを知っていれば成功
        if self.password in self.attacker_knows:
            self.attacker_sessions += 1
            return True
        return False

    def attacker_set_forward(self):
        # 図1：セッションがあるあいだは自動転送の設定を追加できる
        assert self.attacker_sessions > 0
        self.forward_to_attacker = True

    def delete_forward(self):
        self.forward_to_attacker = False

    def readable(self):
        # 設問の「読める状態」の三つの条件
        return (self.attacker_sessions > 0
                or self.password in self.attacker_knows
                or self.forward_to_attacker)


# 表1（アカウントごとに行われた順）
OPS = {
    "(一)": (False, [("A", "change_password"), ("A", "disconnect_all")]),
    "(二)": (False, [("A", "disconnect_all"), ("X", "attacker_login", True), ("A", "change_password")]),
    "(三)": (False, [("A", "change_password"), ("X", "attacker_set_forward"), ("A", "disconnect_all")]),
    "(四)": (True, [("A", "delete_forward"), ("A", "disconnect_all"), ("A", "change_password")]),
    "(五)": (False, [("A", "change_password"), ("X", "attacker_login", False)]),
}

readable = []
log = {}
for no, (fw, ops) in OPS.items():
    acc = Account(fw)
    for op in ops:
        r = getattr(acc, op[1])()
        if len(op) == 3:
            # 表1の「成功」「失敗」が仕様から導けるものと一致するかも確かめる
            assert r == op[2], (no, op)
    log[no] = f"セッション {acc.attacker_sessions}，パスワードを知る {acc.password in acc.attacker_knows}，転送 {acc.forward_to_attacker}"
    if acc.readable():
        readable.append(no)

OPTIONS = {
    "ア": ["(二)", "(三)", "(五)"],
    "イ": ["(二)", "(三)"],
    "ウ": ["(二)", "(三)", "(四)", "(五)"],
    "エ": ["(二)", "(五)"],
    "オ": ["(三)", "(五)"],
    "カ": ["(五)"],
}
correct, notes = [], {}
for mark, sel in OPTIONS.items():
    ok = sel == readable
    notes[mark] = f"選択肢 {sel} / 読める状態が残るもの {readable} → {'一致' if ok else '不一致'}（各状態 {log}）" if mark == "ア" else f"選択肢 {sel} / 正しくは {readable}"
    if ok:
        correct.append(mark)
report(correct, notes)
