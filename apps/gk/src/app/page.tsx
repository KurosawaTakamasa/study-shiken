/*
  トップページ（/）。中身は共有の部品（packages/cert-ui/src/pages/Home.tsx）で、このサイトの設定・回の一覧・よくある質問を渡す。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）。

  ■ AIB のトップ（apps/aib/src/app/page.tsx）との違い（2026-12-13 の GK-4）
    - 解説記事への案内は、まだ出さない（記事は GK-5 で書く。記事がないのに案内を出すと、行き止まりになるため）
    - 構造化データ（JSON-LD）は、まだ出さない（公開の前で検索に載せないため。src/lib/faq.ts の説明）
    - 非公式の表示（「このサイトは JDLA とは関係のない…」。開発者の決定 Q2）は、共有の部品の「試験のかたち」の欄の説明に出る
      （src/lib/site.ts の examFormat の note）。フッターにも出る（site.ts の disclaimer）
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
