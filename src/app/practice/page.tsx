/*
  ================================================================
  /practice：練習のセット一覧
  ================================================================
  5問（アルゴリズム4問・セキュリティ1問）の短い練習を並べます。すべて無料で、ログインしなくても解けます。
  中身は模擬試験の一覧（/mock）と共通の部品 SetListPage です（説明は src/app/mock/page.tsx）。
*/

import { SetListPage } from "@/components/sets/SetListPage";
import { publicPage } from "@/lib/seo";

// 題名・説明・正規の URL（検索結果に出る。src/lib/seo.ts）
export const metadata = publicPage(
  "/practice",
  "科目B 練習問題（5問・時間制限なし、第1〜3回は無料）",
  "基本情報技術者試験 科目Bの練習問題。5問（アルゴリズム4問・情報セキュリティ1問）の短いセットを、時間の制限なしで解けます。第1〜3回は無料。全問に解説つきで、すきま時間の対策に使えます。",
);

export default function PracticeListPage() {
  return <SetListPage mode="practice" />;
}
