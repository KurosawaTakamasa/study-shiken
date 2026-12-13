-- ================================================================
-- 自分のアイコンの画像（2026-12-14 開発者の依頼「マイページで自分のアイコンの画像を変えられるようにして」）
-- ================================================================
-- 入口のマイページで選んだ画像を、本人だけが見られるように置く（apps/api/src/routes/avatar.ts）。
--   userId    … 利用者の ID（1人1行）。API はログインの印から取り出した ID だけを入れる
--   mime      … 画像の形式（"image/webp"・"image/jpeg"・"image/png" のどれか。API で中身と合うかを確かめてから書く）
--   data      … 画像の中身（BLOB ＝ 文字ではなくバイトの並びのまま入れる型）。256×256 に小さくしたもので、150KB まで
--   updatedAt … 最後に変えた日時（ISO 8601）
--
-- ■ R2（ファイルの置き場）ではなく D1 に置く理由
--   画像は1人1枚・150KB までと小さく、本人にしか見せないので、ほかの記録と同じ D1 に置けば、
--   新しい置き場所（バケット）を作らずにすみ、退会でほかの記録と一緒に消えます（routes/account.ts の USER_TABLES）。
--   週1回の控え（scheduled/backup.ts の BACKUP_TABLES）には入れません（なくなっても、選び直せばすむため）。
-- 新しい表を足すだけなので、古い版の API が動いていても困らない（.github/workflows/deploy.yml の決まり）。
CREATE TABLE UserAvatar (
  userId    TEXT PRIMARY KEY,
  mime      TEXT NOT NULL,
  data      BLOB NOT NULL,
  updatedAt TEXT NOT NULL
);
