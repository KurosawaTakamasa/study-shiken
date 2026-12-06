-- ================================================================
-- 共通テスト（情報Ⅰ・生物）の記録を、アカウントにも保存する表（G-6。docs/spec/17-growth.md 4-5）
-- ================================================================
-- 情報Ⅰ・生物のサイトは、ログインなしで使え、記録は端末の中（localStorage）にだけあります。
-- 利用者が「アカウントに保存」を押したときだけ、その記録をこの表に写します（自動では写さない）。
-- 中身は localStorage のキーごとの中身そのもの（G-1 の書き出しのファイルの data と同じ）で、新しい形は作りません。
--
--   userId    … 利用者の ID（"user" の id）。API はログインの印から取り出した ID だけを入れる（画面から届いた値は使わない）
--   site      … どのサイトの記録か（'joho1' か 'bio'。CHECK で、ほかの値を断る）
--   key       … localStorage のキーの名前（どのキーを受け付けるかは API の中で決める。apps/*/src/lib/backup-spec.ts）
--   payload   … キーの中身の JSON の文字列（CHECK の json_valid で形の崩れを断る。大きさの上限は API で確かめる）
--   updatedAt … 最後に保存した日時（ISO 8601）
--
-- 主キーは (userId, site, key)。1人・1サイト・1キーにつき1行で、保存するたびに上書きする（INSERT … ON CONFLICT DO UPDATE）。
-- 主キーの先頭が userId なので、「本人の行だけを読む」「退会で本人の行を消す」は、この主キーの索引だけで速く探せる
-- （別の索引は要らない）。
--
-- 退会したときは、apps/api/src/routes/account.ts の USER_TABLES に入れてあるので、ほかの記録と一緒に消える。
-- 新しい表を足すだけ（今の表は変えない）なので、古い版の API が動いていても困らない（.github/workflows/deploy.yml の決まり）。

CREATE TABLE KyotsuRecord (
  userId    TEXT NOT NULL,
  site      TEXT NOT NULL CHECK (site IN ('joho1', 'bio')),
  "key"     TEXT NOT NULL,                          -- key は SQL の言葉でもあるので、念のため "" で囲む
  payload   TEXT NOT NULL CHECK (json_valid(payload)),
  updatedAt TEXT NOT NULL,
  PRIMARY KEY (userId, site, "key")
);
