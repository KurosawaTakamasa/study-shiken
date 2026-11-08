/*
  ================================================================
  /practice：練習のセット一覧
  ================================================================
  5問（アルゴリズム4問・セキュリティ1問）の短い練習を並べます。第1〜3回は無料、ほかは有料会員向けです。
  中身は模擬試験の一覧（/mock）と共通の部品 SetListPage です（説明は src/app/mock/page.tsx）。
*/

import { SetListPage } from "@/components/sets/SetListPage";

export const metadata = { title: "練習" };

export default function PracticeListPage() {
  return <SetListPage mode="practice" />;
}
