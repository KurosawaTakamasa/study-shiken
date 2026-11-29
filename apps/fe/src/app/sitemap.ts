/*
  sitemap.xml（このサイトの「検索に出したいページ」の一覧を、検索エンジンに渡すファイル）。
  Next.js の決まった名前のファイルで、/sitemap.xml として出ます（見に来たときに作る。下の「見に来たときに作る」）。

  載せるもの：
    - トップ・模擬試験と練習の一覧・1問ずつ・解説記事の一覧・擬似言語を動かす・今日の1問の一覧・運営者について（src/lib/seo.ts の SITEMAP_PAGES。利用規約・プライバシーポリシーは入口のサイトに移した）
    - 解説記事（/articles/<名前>。src/lib/articles.ts の ARTICLES から）
    - X で配信する「今日の1問」の問題ページ（/q/<問題ID>）のうち、解説が載っている（配信の翌日からの）もの
      正解・解説は、配信の当日まではページの HTML に入っていない（採点のあとに届く）ので、検索に載せても答えは漏れません
      （2026-11-15 開発者の了承。SEO の更新）。
  解答画面・結果・マイページ・ログインなど、検索に出さないページは載せません。

  ■ 載せないことにしたもの（2026-11-21 の SEO の更新。開発者の決定）
    Search Console で「検出 - インデックス未登録」「クロール済み - インデックス未登録」がたくさん出ていたので、
    中身の薄いページ・似たページを sitemap.xml から外し、noindex にしました。
    中身の薄いページが多いと、サイト全体の読みに来る回数（クロール）が後回しにされやすいためです。
    - まだ解説が載っていない（配信の当日まで・まだ配信していない）問題ページ：問題文だけのページなので。
      解説が載る日（配信の翌日。shared/sns.ts の isSnsPageIndexable）になると、ビルドし直さなくても自動で載ります。
      noindex は src/proxy.ts が応答ヘッダーで付けます。
    - セットの開始画面（/sets/<セットID>）：どの回も中身が「分野と難易度の内訳」だけで、互いによく似ているので。
      かわりに、各回の内訳を模擬試験・練習の一覧（/mock・/practice）にまとめ、そちらを検索に出します
      （src/components/sets/SetListPage.tsx。noindex は src/app/sets/[setId]/page.tsx）。

  priority ＝ サイトの中での大事さの目安（0〜1）。検索エンジンが参考にすることがある程度のものです。
  lastModified（最後に変えた日）は、正しい日付がわかるページにだけ付けます。
    - 解説記事：内容を変えた日（updated）を人が書いている
    - 今日の1問の問題ページ（2026-11-18 から）：解説が HTML に入った日（配信の翌日。shared/sns.ts の snsPageLastModified）
  ほかのページには付けません。
  ビルドのたびに「今日」にすると、変わっていないページまで「変わった」と伝えてしまい、かえって信用されなくなるためです。

  ■ 見に来たときに作る（connection）
    どの問題ページを載せるか・その日付は「今日」によって変わります（配信の翌日になると、載るようになる）。
    ビルドのときに作っておくと、次にビルドするまで古いままになるので、
    connection()（「ここから先は、見に来た人がいるときに動かす」という印。src/app/q/page.tsx と同じ）のあとで今日の日付を読みます。
*/

import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { ARTICLES } from "@/lib/articles";
import { SITE_ORIGIN } from "@/lib/brand";
import { SITEMAP_PAGES } from "@/lib/seo";
import { getSnsPageLastModified, isSnsQuestionIndexable } from "@/lib/sns-explanations";
import { allSnsQuestionIds, getPublicSnsBody } from "@/lib/sns-questions";

import { jstDate } from "../../shared/date";

/**
 * sitemap.xml の中身。
 * async（非同期の関数）にしているのは、connection() が終わるのを await で待つためです。
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 見に来たときの日本の日付（どの問題ページを載せるか・その lastModified を決めるため。ファイル先頭の説明）
  await connection();
  const today = jstDate(new Date());

  const pages = SITEMAP_PAGES.map((p) => ({ url: `${SITE_ORIGIN}${p.path === "/" ? "" : p.path}`, priority: p.priority }));
  const articles = ARTICLES.map((a) => ({
    url: `${SITE_ORIGIN}/articles/${a.slug}`,
    priority: 0.7,
    lastModified: a.updated,
  }));
  /*
    配信専用の問題ページ。載せるのは、次の両方にあてはまるものだけです。
      - 公開してよい問題（本番では、開発者が確認した reviewed の問題だけ。getPublicSnsBody）
      - 解説が載っている問題（配信の翌日から。isSnsQuestionIndexable。ファイル先頭の「載せないことにしたもの」）
  */
  const snsQuestions = allSnsQuestionIds()
    .filter((id) => getPublicSnsBody(id) !== undefined && isSnsQuestionIndexable(id, today))
    .map((id) => {
      const lastModified = getSnsPageLastModified(id, today);
      // 載せる問題は配信が済んでいるので日付は決まるが、念のため、決められないときは書かない（undefined の項目を入れない）
      return { url: `${SITE_ORIGIN}/q/${id}`, priority: 0.4, ...(lastModified ? { lastModified } : {}) };
    });
  return [...pages, ...articles, ...snsQuestions];
}
