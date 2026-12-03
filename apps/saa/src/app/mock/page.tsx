/*
  模擬試験の回の一覧（/mock）。中身は共有の部品（packages/cert-ui/src/pages/SetLists.tsx）。
*/

import { mockMetadata, MockListPage } from "@study-shiken/cert-ui/pages/SetLists";

import { SETS } from "@/lib/sets";
import { SHORT_EXAM_NAME, SITE } from "@/lib/site";

/** 題名・説明・正規の URL・SNS のカード */
export const metadata = mockMetadata(SITE, SHORT_EXAM_NAME);

/** 模擬試験の回の一覧のページ */
export default function MockPage() {
  return <MockListPage site={SITE} sets={SETS} />;
}
