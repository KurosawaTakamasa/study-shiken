# sec-0053：図1の対策と表1・表2を書き写し、「B氏が意図していない」かつ「サーバで処理が実行される」要求を判定する。
from pseudo import report

# 表1：機能ごとの対策の導入（「未導入（来月に導入する予定）」は未導入として扱う）
PROTECTED = {"購入の確定": True, "メールアドレスの変更": True, "住所の変更": False}
B_SESSION_TOKEN = {"購入の確定": "B購入", "メールアドレスの変更": "Bメール", "住所の変更": None}

# 表2：(項番, 機能, B氏が意図したか, 要求に含まれる確認値)。どの要求にも B氏の有効なセッションIDの Cookie が付く
REQS = [
    ("(一)", "購入の確定", True, "B購入"),          # B氏の購入画面に埋め込まれていた確認値
    ("(二)", "購入の確定", False, None),            # 罠ページ、確認値なし
    ("(三)", "メールアドレスの変更", False, "攻撃者"),  # 攻撃者自身のセッションの確認値（B氏のものと一致しない）
    ("(四)", "住所の変更", False, None),            # 罠ページ、未導入の機能
    ("(五)", "住所の変更", True, None),             # B氏が自分で操作
]


def executed(func, token):
    """図1：有効な Cookie があり、導入済みなら確認値の一致も必要。未導入なら Cookie だけで実行"""
    if not PROTECTED[func]:
        return True
    return token is not None and token == B_SESSION_TOKEN[func]


got = [no for no, func, intended, tok in REQS if (not intended) and executed(func, tok)]
OPTIONS = {"ア": ["(四)"], "イ": ["(三)", "(四)"], "ウ": ["(二)", "(三)", "(四)"], "エ": ["(四)", "(五)"], "オ": []}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = got == exp
    notes[mark] = f"判定の結果 {got}／選択肢 {exp}" + ("（一致）" if ok else "（不一致）")
    if ok:
        correct.append(mark)
report(correct, notes)
