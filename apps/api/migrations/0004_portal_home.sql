-- ================================================================
-- 入口のホームの「いま取り組んでいる試験」の並べ方を、本人の設定に覚える列（2026-12-14 開発者の依頼）
-- ================================================================
-- portalHome … 並べ方の JSON の文字（{"order":["gk","fe"],"hidden":["sc"]} の形。apps/fe/shared/portal-home.ts）。
--              まだ選んでいなければ NULL（画面は最近解いた順で出す）。中身の形は API で確かめてから書く。
-- 本人の設定の表（UserSettings）に1列を足すだけ（今の列は変えない）なので、古い版の API が動いていても困らない
-- （.github/workflows/deploy.yml の決まり）。退会したときは、UserSettings の行ごと消える（routes/account.ts）。
ALTER TABLE UserSettings ADD COLUMN portalHome TEXT;
