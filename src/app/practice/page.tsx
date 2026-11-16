/*
  ================================================================
  /practice：練習のセット一覧
  ================================================================
  5問（アルゴリズム4問・セキュリティ1問）の短い練習を並べます。すべて無料で、第1〜5回はログインしなくても解けます（第6回からはログインが必要。shared/guest-access.ts）。
  中身は模擬試験の一覧（/mock）と共通の部品 SetListPage です（説明は src/app/mock/page.tsx）。
*/

import { SetListPage } from "@/components/sets/SetListPage";
import { publicPage } from "@/lib/seo";
import { getSetsByMode } from "@/lib/sets";

import { GUEST_SET_LIMIT } from "../../../shared/guest-access";

/* 練習の回の数（例：30）。題名に書くために sets.json から数える（理由は src/app/mock/page.tsx と同じ） */
const PRACTICE_COUNT = getSetsByMode("practice").length;

// 題名・説明・正規の URL（検索結果に出る。src/lib/seo.ts）。2026-11-16 から「全◯回無料・第1〜◯回は登録不要」（理由は mock/page.tsx）
export const metadata = publicPage(
  "/practice",
  `科目B 練習問題（5問・時間制限なし、全${PRACTICE_COUNT}回無料・第1〜${GUEST_SET_LIMIT.practice}回は登録不要）`,
  `基本情報技術者試験 科目Bの練習問題。5問（アルゴリズム4問・情報セキュリティ1問）の短いセットを、時間の制限なしで解けます。全${PRACTICE_COUNT}回すべて無料で、第1〜${GUEST_SET_LIMIT.practice}回は会員登録なしで解けます（第${GUEST_SET_LIMIT.practice + 1}回からは無料の会員登録で）。全問に解説つきで、すきま時間の対策に使えます。`,
);

export default function PracticeListPage() {
  return <SetListPage mode="practice" />;
}
