/*
  トップページ（/）。中身は共有の部品（packages/cert-ui/src/pages/Home.tsx）で、このサイトの設定・回の一覧・よくある質問を渡す。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）。
*/

import { homeMetadata, HomePage } from "@study-shiken/cert-ui/pages/Home";

import { FAQ } from "@/lib/faq";
import { SETS } from "@/lib/sets";
import { HOME_TITLE, SITE } from "@/lib/site";

/** 題名・説明・正規の URL・SNS のカード */
export const metadata = homeMetadata(SITE, HOME_TITLE);

/** トップページ */
export default function Home() {
  return <HomePage site={SITE} sets={SETS} faq={FAQ} />;
}
