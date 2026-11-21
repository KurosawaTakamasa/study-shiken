# sec-0056：暗号化する場所と鍵の保管場所から、表1の各立場が平文を読めるかを判定する。
# 図1・図2の記述を「どの層のデータが平文か」「鍵がどこにあるか」のデータに書き写し、立場ごとに関数で判定する。
from pseudo import report

# 各案について、データの各段階が平文か（True）暗号文か（False）
#  sql   : SQL で参照したときに返る内容（DBMS が返すもの）
#  file  : DBMS がストレージから受け取るデータベースのファイルの内容（＝バックアップに書き出す内容。図1の3つ目）
#  disk  : ディスクに実際に書かれている内容
#  key   : 鍵の場所
PLANS = {
    # 案1：AP サーバで暗号化してから DBMS に渡す → DB の中身は全て暗号文。鍵は鍵管理サーバ（DB管理者はログインできない）
    "案1": {"sql": False, "file": False, "disk": False, "key": "鍵管理サーバ"},
    # 案2：DBMS がディスクに書くときに暗号化。SQL では復号された値。ストレージから受け取るファイルは暗号文。鍵は DB サーバ内蔵ディスク
    "案2": {"sql": True, "file": False, "disk": False, "key": "DBサーバ内蔵ディスク"},
    # 案3：ストレージ装置が暗号化。DBMS には復号済みが渡る → SQL もファイルも平文。ディスクは暗号文、鍵はストレージ制御部（ディスクにはない）
    "案3": {"sql": True, "file": True, "disk": False, "key": "ストレージ制御部"},
}

def can_read(plan, who):
    p = PLANS[plan]
    if who == "(一)":   # DB管理者：SQL と DB サーバ上のファイル（DB サーバ内蔵ディスクの鍵を含む）
        if p["sql"]:
            return True
        # 鍵が DB サーバ上にあり、暗号文のファイルも手に入るなら復号できる
        return p["key"] == "DBサーバ内蔵ディスク"
    if who == "(二)":   # テープ：バックアップ＝ file の内容をそのまま。鍵は書き出されない（図1）
        return p["file"]
    if who == "(三)":   # ディスクだけ。鍵がディスクにあれば読める
        return p["disk"] or p["key"] == "ディスク"

def readers(plan):
    r = [w for w in ("(一)", "(二)", "(三)") if can_read(plan, w)]
    return "，".join(r) if r else "なし"

answer = tuple(readers(pl) for pl in ("案1", "案2", "案3"))
print("判定", answer)
ROWS = [
    ("なし", "なし", "なし"),
    ("なし", "なし", "(一)，(二)"),
    ("なし", "(一)", "(一)"),
    ("なし", "(一)", "(一)，(二)"),
    ("(一)", "(一)", "(一)，(二)"),
    ("なし", "(一)，(二)", "(一)，(二)"),
]
correct, notes = [], {}
for mark, row in zip("アイウエオカ", ROWS):
    ok = row == answer
    notes[mark] = f"{'一致' if ok else '不一致'}：選択肢 {row}／判定 {answer}"
    if ok:
        correct.append(mark)
report(correct, notes)
