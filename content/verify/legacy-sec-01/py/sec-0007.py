"""
sec-0007：IaaS・委託先を使うときの責任分界（だれが脆弱性に対処するか）

■ 問題の要約
  図1の運用の分担にもとづき，表1の各指摘事項の脆弱性に対処すべき組織（C社・E社・F社）の組合せを選ぶ。

■ 確かめ方
  図1の分担を「管理対象 → 担当組織」の辞書に書き写し，表1の各指摘がどの管理対象の脆弱性かを
  データにして，担当組織を関数で引く。その結果と解答群の各行を比べる。
"""
from pseudo import report

# 図1の分担（根拠の文をコメントに）
OWNER = {
    # 「E社は，データセンタの設備，物理サーバ，ネットワーク機器及び仮想化基盤（ハイパーバイザ）を管理する」
    "データセンタ設備": "E社", "物理サーバ": "E社", "ネットワーク機器": "E社", "仮想化基盤": "E社",
    # 「仮想サーバのOS，Webサーバソフトウェア及びDBMSの導入と更新は，C社の情報システム課が行う」
    "OS": "C社", "Webサーバソフトウェア": "C社", "DBMS": "C社",
    # 「Webアプリケーションのプログラムの開発と保守は，F社に委託…脆弱性の修正が含まれる」
    "Webアプリケーション": "F社",
}

# 表1：指摘事項 → 脆弱性がある管理対象
FINDINGS = {
    "(一)": "Webアプリケーション",     # 会員登録画面の入力値をそのままSQL文に組み込む（SQLインジェクション）
    "(二)": "Webサーバソフトウェア",   # Webサーバソフトウェアのバージョンが古い
    "(三)": "仮想化基盤",             # 仮想化基盤のソフトウェアの修正版が未適用
}


def responsible(item):
    """指摘事項の番号から，対処すべき組織を返す。"""
    return OWNER[FINDINGS[item]]


expected = tuple(responsible(k) for k in ["(一)", "(二)", "(三)"])
print("分担から求めた組合せ：", expected)

OPTIONS = {
    "ア": ("F社", "F社", "E社"),
    "イ": ("F社", "C社", "C社"),
    "ウ": ("F社", "C社", "E社"),
    "エ": ("C社", "C社", "E社"),
    "オ": ("F社", "E社", "E社"),
    "カ": ("C社", "F社", "E社"),
}

correct, notes = [], {}
for mark, row in OPTIONS.items():
    diffs = [f"{k}は{exp}（選択肢は{got}）" for k, exp, got in zip(["(一)", "(二)", "(三)"], expected, row) if exp != got]
    if not diffs:
        correct.append(mark)
        notes[mark] = "分担 (一)F社・(二)C社・(三)E社 と一致"
    else:
        notes[mark] = "不一致：" + "，".join(diffs)
    print(mark, row, notes[mark])

report(correct, notes)
