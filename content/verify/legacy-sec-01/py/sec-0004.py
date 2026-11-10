"""
sec-0004：貸与PCの紛失時，内蔵ストレージを取り外して別PCで読まれるリスクを低減する対策を選ぶ問題

確かめ方：
  Fさんが気付いたリスク（問題文の p）を「攻撃の手順」としてデータにする：
    取り外したストレージを別PCに接続 → ログインを経由しない → 平文のファイルを読める。
  各選択肢の対策を、この手順のどこを止めるかという属性に書き直し、
  「別PCに接続したときにファイルが読めなくなる」ものだけを条件を満たすとする。
"""
from pseudo import report

# 図1：内蔵ストレージは暗号化していない／ログインは利用者IDとパスワード
# 問題文：「内蔵ストレージを取り外して別のPCに接続すれば，ログインしなくてもファイルを読み取れてしまう」


def readable_after_removal(m):
    """対策 m を入れた後も、取り外したストレージから第三者がファイルを読めるか"""
    # 別PCに接続する経路では、貸与PCのログイン（パスワード）は通らない
    if m["encrypt_storage"]:
        return False          # 暗号化されていれば鍵がないと読めない
    return True               # それ以外は平文のまま読める


OPTIONS = {
    "ア": dict(text="定義ファイルを毎日手動でも更新", encrypt_storage=False, note="マルウェア対策で，物理的な取り外しに無関係"),
    "イ": dict(text="内蔵ストレージ全体を暗号化", encrypt_storage=True, note="別PCに接続しても復号できない"),
    "ウ": dict(text="ログインパスワードを長く複雑に", encrypt_storage=False, note="ログインを経由しない経路なので効かない"),
    "エ": dict(text="バックアップを1日に複数回", encrypt_storage=False, note="可用性の対策で，漏えいは防げない"),
    "オ": dict(text="会社名と連絡先のラベルを貼る", encrypt_storage=False, note="返却の可能性は上がるが，読み取りは防げない"),
}

correct, notes = [], {}
for mark, m in OPTIONS.items():
    leak = readable_after_removal(m)
    notes[mark] = f"{m['text']}：取り外し後に読めるか={leak}（{m['note']}）"
    if not leak:
        correct.append(mark)
report(correct, notes)
