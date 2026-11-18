/*
  sitemap.xml（このサイトの「検索に出したいページ」の一覧を、検索エンジンに渡すファイル）。
  Next.js の決まった名前のファイルで、/sitemap.xml として出ます（中身はビルドのときに作られる）。

  載せるもの：
    - トップ・模擬試験と練習の一覧・1問ずつ・今日の1問の一覧・法務ページ（src/lib/seo.ts の SITEMAP_PAGES）
    - すべてのセットの開始画面（/sets/<セットID>。content/sets/sets.json から）
    - 解説記事（/articles/<名前>。src/lib/articles.ts の ARTICLES から）
    - X で配信する「今日の1問」の問題ページ（/q/<問題ID>。src/lib/sns-questions.ts の公開してよい問題）
      正解・解説はページの HTML に入っていない（採点のあとに届く）ので、検索に載せても答えは漏れません
      （2026-11-15 開発者の了承。SEO の更新）。
  解答画面・結果・マイページ・ログインなど、検索に出さないページは載せません。

  priority ＝ サイトの中での大事さの目安（0〜1）。検索エンジンが参考にすることがある程度のものです。
  lastModified（最後に変えた日）は、正しい日付がわかるページにだけ付けます。
    - 解説記事：内容を変えた日（updated）を人が書いている
    - 今日の1問の問題ページ（2026-11-18 から）：配信の予定から決まる。配信の当日は配信の日（問題文だけのページが出た日）、
      翌日からは解説が HTML に入った日（配信の翌日）。まだ配信していない問題には付けない（shared/sns.ts の snsPageLastModified）
  ほかのページには付けません。
  ビルドのたびに「今日」にすると、変わっていないページまで「変わった」と伝えてしまい、かえって信用されなくなるためです。

  ■ 見に来たときに作る（connection）
    問題ページの日付は「今日」によって変わります（配信の翌日になると、解説が入った日に変わる）。
    ビルドのときに作っておくと、次にビルドするまで古い日付のままになるので、
    connection()（「ここから先は、見に来た人がいるときに動かす」という印。src/app/q/page.tsx と同じ）のあとで今日の日付を読みます。
*/

import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { ARTICLES } from "@/lib/articles";
import { SITE_ORIGIN } from "@/lib/brand";
import { SITEMAP_PAGES } from "@/lib/seo";
import { getAllSets } from "@/lib/sets";
import { getSnsPageLastModified } from "@/lib/sns-explanations";
import { allSnsQuestionIds, getPublicSnsBody } from "@/lib/sns-questions";

import { jstDate } from "../../shared/date";

/**
 * sitemap.xml の中身。
 * async（非同期の関数）にしているのは、connection() が終わるのを await で待つためです。
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // 見に来たときの日本の日付（問題ページの lastModified を決めるため。ファイル先頭の説明）
  await connection();
  const today = jstDate(new Date());

  const pages = SITEMAP_PAGES.map((p) => ({ url: `${SITE_ORIGIN}${p.path === "/" ? "" : p.path}`, priority: p.priority }));
  // セットは、どれもだれでも解ける（2026-11-16 からすべて無料）ので、同じ大事さにする
  const sets = getAllSets().map((s) => ({ url: `${SITE_ORIGIN}/sets/${s.id}`, priority: 0.8 }));
  const articles = ARTICLES.map((a) => ({
    url: `${SITE_ORIGIN}/articles/${a.slug}`,
    priority: 0.7,
    lastModified: a.updated,
  }));
  // 配信専用の問題ページ。本番では、開発者が確認した（reviewed）問題だけが公開される（getPublicSnsBody）
  const snsQuestions = allSnsQuestionIds()
    .filter((id) => getPublicSnsBody(id) !== undefined)
    .map((id) => {
      const lastModified = getSnsPageLastModified(id, today);
      // 日付が決められない（まだ配信していない）問題は、lastModified を書かない（undefined の項目を入れない）
      return { url: `${SITE_ORIGIN}/q/${id}`, priority: 0.4, ...(lastModified ? { lastModified } : {}) };
    });
  return [...pages, ...sets, ...articles, ...snsQuestions];
}
