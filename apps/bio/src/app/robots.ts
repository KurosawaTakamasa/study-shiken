/*
  robots.txt（検索エンジンの巡回ロボットに「どこを読んでよいか」を伝えるファイル）。Next.js の決まった名前のファイルで、/robots.txt として出ます。

  公開の前（src/lib/brand.ts の INDEXABLE が false）は、読むこと自体は止めず、sitemap.xml も知らせません。
  検索に載せないのは、ページの noindex（layout.tsx）とヘッダーの X-Robots-Tag（next.config.ts）で行います。
  robots.txt で読むのを止めてしまうと、ロボットが noindex を読めず、URL だけが検索結果に残ることがあるためです（Google の説明）。
*/

import type { MetadataRoute } from "next";

import { INDEXABLE, SITE_ORIGIN } from "@/lib/brand";

/*
  ■ dev（確かめ用）の Worker では、すべてのページを読まないでほしいと伝える（2026-12-02 の SEO の確認で直した）
  dev は https://study-shiken-<アプリ>-dev.<workers.dev の名前> に出していて、本番と同じページがもう1つの URL で見えます。
  検索エンジンに載ると、本番のページと中身が重なり、本番の評価が分かれたり、確かめ途中の画面が検索に出たりします。
  そこで dev へ出す組み立てのときだけ（package.json の deploy:dev が NEXT_PUBLIC_SITE_ENV=dev を入れる）、
  robots.txt を「Disallow: /」（どこも読まない）にし、sitemap.xml も知らせません。
  あわせて、すべての応答に「X-Robots-Tag: noindex, nofollow」を付けています（next.config.ts の headers）。
  robots.txt は「読まない」お願い、X-Robots-Tag は「読んでも載せない」お願いです。
  robots.txt を守らないロボットや、robots.txt を読む前にページを開いたロボットにも「載せない」が伝わるよう、両方を付けます。
  （robots.txt で読むのを止めると、ロボットは X-Robots-Tag を読めないので、もし dev の URL がすでに検索に載っていたら、
   消すには Search Console の「削除」を使います。dev は確かめ用で、だれかに見せるための URL ではないので、読むのも止めます。）
  NEXT_PUBLIC_ で始まる環境変数は、ビルドのときに値がプログラムに書き込まれます（秘密の値ではない）。
  本番・手元の組み立てでは入らないので、本番の robots.txt は今までと変わりません。
*/
const IS_DEV_SITE = process.env.NEXT_PUBLIC_SITE_ENV === "dev";

/** robots.txt の中身（dev の組み立てでは、どこも読まないでほしいと伝える） */
export default function robots(): MetadataRoute.Robots {
  if (IS_DEV_SITE) return { rules: { userAgent: "*", disallow: "/" } };
  return INDEXABLE ? { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_ORIGIN}/sitemap.xml` } : { rules: { userAgent: "*", allow: "/" } };
}
