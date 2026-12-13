-- ================================================================
-- 試験ごとの受験日（2026-12-14 開発者の依頼「マイページで試験日の管理ができるようにして」）
-- ================================================================
-- 入口のマイページで、試験ごとに受験日を入れる・消す（apps/api/src/routes/exam-dates.ts・apps/fe/shared/exam-dates.ts）。
--   userId    … 利用者の ID。API はログインの印から取り出した ID だけを入れる（画面から届いた値は使わない）
--   exam      … 試験の ID（"fe"・"gk" など。どの値を受け付けるかは API で確かめる）
--   date      … 受験日 "YYYY-MM-DD"（日本の日付）
--   updatedAt … 最後に保存した日時（ISO 8601）
-- 主キーは (userId, exam)。1人・1試験につき1行で、保存するたびに上書きする。
-- 主キーの先頭が userId なので、「本人の行だけを読む」「退会で消す」は主キーの索引だけで速く探せる。
-- 退会したときは routes/account.ts の USER_TABLES に入れてあるので、ほかの記録と一緒に消える。
-- 新しい表を足すだけなので、古い版の API が動いていても困らない（.github/workflows/deploy.yml の決まり）。
CREATE TABLE ExamDate (
  userId    TEXT NOT NULL,
  exam      TEXT NOT NULL,
  date      TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  PRIMARY KEY (userId, exam)
);
