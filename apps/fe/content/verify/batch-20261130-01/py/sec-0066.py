# sec-0066：図2の点検基準で SQL インジェクションの脆弱性ありの機能を求める
from pseudo import report

# 表1・表2 を書き写す。origin は図1の「ブラウザから送られる値」かサーバ内部の値か
FUNCS = {
    "(一)": ("文字列の連結", "検索語", "入力欄", "browser_check"),          # ブラウザ上で50文字以内
    "(二)": ("プレースホルダ", "会員番号", "クッキー", "none"),
    "(三)": ("文字列の連結", "商品番号", "URL", "server_digits"),          # アプリで半角数字だけ、拒否
    "(四)": ("文字列の連結", "並び順", "隠し項目", "none"),
    "(五)": ("文字列の連結", "集計日", "サーバの時刻", "none"),
    "(六)": ("文字列の連結", "問合せ番号", "入力欄", "browser_digits"),    # ブラウザ上だけで半角数字
}
FROM_BROWSER = {"入力欄", "隠し項目", "クッキー", "URL"}  # 図1の4点目


def vulnerable(build, origin, check):
    if build == "プレースホルダ":  # 図2の1点目
        return False
    if origin not in FROM_BROWSER:  # 図2の2点目：サーバ内部の値だけ
        return False
    # 図2の3・4点目：サーバ側の半角数字の確認＋拒否だけが対策済み。ブラウザ上の確認はみなさない
    return check != "server_digits"


ans = {k for k, (b, _v, o, c) in FUNCS.items() if vulnerable(b, o, c)}
OPTIONS = {
    "ア": {"(一)"},
    "イ": {"(一)", "(四)"},
    "ウ": {"(一)", "(六)"},
    "エ": {"(一)", "(四)", "(六)"},
    "オ": {"(一)", "(三)", "(四)", "(六)"},
    "カ": {"(一)", "(二)", "(四)", "(六)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == ans
    notes[mark] = f"{sorted(s)}：{'一致' if ok else '不一致'}（不足 {sorted(ans - s)}、余分 {sorted(s - ans)}）"
    if ok:
        correct.append(mark)
print("脆弱性あり", sorted(ans))
report(correct, notes)
