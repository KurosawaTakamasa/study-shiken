# sec-0041 の検証：図1の前提（攻撃者が手を出せるもの）と図2の各方式を Python のデータに書き写し，
# 「顧客が比べる・検証に使う基準の値（ハッシュ値，公開鍵，パスワード）を攻撃者が差し替えられるか」で判定する。
from pseudo import report

# 図1：攻撃者が自由に書き換えられるのは WebサーバW 上のファイルと Webページだけ。
# メール配信システム・署名用の秘密鍵の端末・顧客の端末には手を出せない。
# ハッシュ関数と電子署名は安全（同じハッシュ値の別ファイルも，秘密鍵なしの正しい署名も作れない）。
ATTACKER_CAN_WRITE = {"WebサーバW"}

# 図2：各方式で，顧客が判定の基準にするものが「どこから来るか」と，その判定の性質
METHODS = {
    # (一) ハッシュ値は W 上のページに掲載 → 攻撃者は偽ファイルと，その偽ファイルのハッシュ値に掲載を書き換えられる
    "(一)": {"reference_from": "WebサーバW", "kind": "hash"},
    # (二) ハッシュ値は A社のメール配信システムから，事前登録のアドレスへ → 攻撃者は手を出せない
    "(二)": {"reference_from": "メール配信システム", "kind": "hash"},
    # (三) 公開鍵は契約時に別の手段で受け取る。署名は専用端末の秘密鍵 → 偽ファイルに正しい署名を付けられない
    "(三)": {"reference_from": "契約時の別の手段", "kind": "signature"},
    # (四) 公開鍵を W からダウンロード → 攻撃者は自分の鍵の組で署名し直し，公開鍵も差し替えられる
    "(四)": {"reference_from": "WebサーバW", "kind": "signature"},
    # (五) パスワード付き ZIP。展開できるかは改ざんの有無を表さない（攻撃者も同じパスワードで ZIP を作れる，
    #      パスワードは W 上のページにあり書き換えも可能）
    "(五)": {"reference_from": "WebサーバW", "kind": "zip"},
}

def detects(m):
    """方式 m で，ファイルFの置き換えを顧客が確実に検知できるか"""
    if m["kind"] == "zip":
        return False   # 展開できることは完全性の確認にならない
    # ハッシュ値・公開鍵という「基準」を攻撃者が差し替えられるなら，偽ファイルに合わせた基準にされて検知できない
    return m["reference_from"] not in ATTACKER_CAN_WRITE

ok_set = {k for k, m in METHODS.items() if detects(m)}
OPTIONS = {
    "ア": {"(一)", "(二)", "(三)"}, "イ": {"(二)", "(三)"}, "ウ": {"(二)", "(三)", "(四)"},
    "エ": {"(二)", "(三)", "(五)"}, "オ": {"(三)", "(四)"}, "カ": {"(三)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == ok_set
    extra, missing = sorted(s - ok_set), sorted(ok_set - s)
    notes[mark] = f"{sorted(s)}：" + ("検知できる方式の集合と一致" if ok else
        f"余分 {extra}（検知できない）" * bool(extra) + f" 不足 {missing}（検知できるのに入っていない）" * bool(missing))
    if ok:
        correct.append(mark)
print("検知できる方式：", sorted(ok_set))
report(correct, notes)
