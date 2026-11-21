# sec-0056：暗号化する場所と鍵の場所から，各立場が平文を読めるかを判定する。
from pseudo import report

# 各案で「どこに何の形でデータがあり，鍵がどこにあるか」を図1・図2から書き写す
# sql: DB管理者が SQL で見るデータが平文か / tape: テープに書かれるデータが平文か / disk: ディスク上のデータが平文か
# key_db: DB管理者が触れる場所（DBサーバ上のファイル）に鍵があるか / key_tape / key_disk: その媒体に鍵があるか
PLANS = {
    # 案1：AP で暗号化してから DBMS へ。DBには暗号文。鍵は鍵管理サーバ（DB管理者はログイン不可）
    "案1": dict(sql=False, dbfile=False, tape=False, disk=False, key_db=False, key_tape=False, key_disk=False),
    # 案2：DBMS がディスクに書くとき暗号化，SQL では復号された値。バックアップは復号せず書き出し鍵は書き出さない。
    #      鍵は DBサーバの内蔵ディスク（ストレージ装置のディスクではない）
    "案2": dict(sql=True, dbfile=False, tape=False, disk=False, key_db=True, key_tape=False, key_disk=False),
    # 案3：ストレージ装置がディスクで暗号化。DBMS には復号済みが渡る → SQL・バックアップは平文。
    #      鍵はストレージ装置の制御部（ディスクにはない）
    "案3": dict(sql=True, dbfile=True, tape=True, disk=False, key_db=False, key_tape=False, key_disk=False),
}

def readers(p):
    r = set()
    # (一) DB管理者：SQL かDBサーバ上のファイル（鍵があれば暗号文も復号できる）
    if p["sql"] or p["dbfile"] or (p["key_db"] and not p["sql"] and False):
        r.add("(一)")
    # (二) テープだけ：平文で書かれているか，鍵も一緒に書かれているか
    if p["tape"] or p["key_tape"]:
        r.add("(二)")
    # (三) ディスクだけ：平文か，鍵が同じディスクにあるか
    if p["disk"] or p["key_disk"]:
        r.add("(三)")
    return r

truth = {k: readers(v) for k, v in PLANS.items()}
def parse(x): return set() if x == "なし" else set(x.split("，"))
ROWS = {
    "ア": ("なし", "なし", "なし"),
    "イ": ("なし", "なし", "(一)，(二)"),
    "ウ": ("なし", "(一)", "(一)"),
    "エ": ("なし", "(一)", "(一)，(二)"),
    "オ": ("(一)", "(一)", "(一)，(二)"),
    "カ": ("なし", "(一)，(二)", "(一)，(二)"),
}
correct, notes = [], {}
for mark, row in ROWS.items():
    got = {f"案{i+1}": parse(x) for i, x in enumerate(row)}
    ok = got == truth
    diff = {k: (sorted(got[k]), sorted(truth[k])) for k in truth if got[k] != truth[k]}
    notes[mark] = "一致" if ok else f"違う案（選択肢, 判定）：{diff}"
    if ok:
        correct.append(mark)
report(correct, notes)
