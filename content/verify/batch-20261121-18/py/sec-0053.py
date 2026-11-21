# sec-0053：図1の対策（確認値の照合）と表1・表2を Python のデータに書き写し、
# 「B氏が意図していない」かつ「サーバで処理が実行される」要求を判定する
from pseudo import report

# 表1：機能ごとの対策の導入の状況
PROTECTED = {"購入の確定": True, "メールアドレスの変更": True, "送付先の住所の変更": False}
# 図1：確認値はセッションに対応付けて記録。B氏の画面の確認値だけが B氏のセッションの記録と一致する
B_TOKEN = "B氏の画面の確認値"
# 表2：(機能, 意図したか, 要求に含まれる確認値)。全て B氏の有効なセッションIDのCookie付き
REQ = {
    "(一)": ("購入の確定", True, B_TOKEN),              # B氏が自分で購入ボタン
    "(二)": ("購入の確定", False, None),                # 罠ページ、確認値なし
    "(三)": ("メールアドレスの変更", False, "攻撃者のセッションの確認値"),  # 他人のセッションの値は一致しない
    "(四)": ("送付先の住所の変更", False, None),        # 罠ページ、未導入の機能
    "(五)": ("送付先の住所の変更", True, None),         # B氏が自分で変更ボタン
}

def executed(func, token):
    """図1：導入済みは Cookie 有効かつ確認値がセッションの記録と一致したときだけ実行。未導入は Cookie だけで実行"""
    if not PROTECTED[func]:
        return True
    return token == B_TOKEN

answer = [k for k, (f, intended, tok) in REQ.items() if (not intended) and executed(f, tok)]
print("意図せず実行される要求", answer)

OPTIONS = {
    "ア": ["(四)"], "イ": ["(三)", "(四)"], "ウ": ["(二)", "(三)", "(四)"],
    "エ": ["(四)", "(五)"], "オ": [],
}
notes = {}
for mark, v in OPTIONS.items():
    detail = []
    for k in v:
        f, intended, tok = REQ[k]
        detail.append(f"{k}:意図={intended},実行={executed(f, tok)}")
    notes[mark] = f"{v} {'＝' if v == answer else '≠'} 判定結果 {answer}（{'; '.join(detail)}）"
correct = [k for k, v in OPTIONS.items() if v == answer]
report(correct, notes)
