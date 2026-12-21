/*
  分野別の練習の回の一覧（/practice）。中身は共有の部品（packages/cert-ui/src/pages/SetLists.tsx）。
*/

import { practiceMetadata, PracticeListPage } from "@study-shiken/cert-ui/pages/SetLists";

import { SETS } from "@/lib/sets";
import { SHORT_EXAM_NAME, SITE } from "@/lib/site";

/** 題名・説明・正規の URL・SNS のカード */
export const metadata = practiceMetadata(SITE, SHORT_EXAM_NAME);

/** 分野別の練習の回の一覧のページ */
export default function PracticeIndexPage() {
  return <PracticeListPage site={SITE} sets={SETS} />;
}
