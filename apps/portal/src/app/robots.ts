/*
  robots.txt（検索エンジンの巡回ロボットに「どこを読んでよいか」を伝えるファイル）。
  Next.js の決まった名前のファイルで、/robots.txt として出ます。すべてのページを読んでよいことにし、sitemap.xml の場所を伝えます。
*/

import type { MetadataRoute } from "next";

import { SITE_ORIGIN } from "@/lib/brand";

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
/*
  ■ 入口の下へ移した試験のサイト（2026-12-20〜。docs/spec/23-path-migration.md）
  study-shiken.com/robots.txt は、このアプリ（入口）が出す1つだけなので、/clf/ などへ移した試験の sitemap.xml の場所もここで伝える。
  移した試験が増えたら、ここに足す
*/
// 2026-12-21 の PM-4 で、基本情報・情報Ⅰ・生物を足した。同じ日に、はじめから /dva/ にある AWS デベロッパー アソシエイトを足した
const MOVED_SITE_PATHS = ["/clf", "/aib", "/saa", "/sc", "/gkentei", "/python-jissen", "/aif", "/fe", "/joho1", "/bio", "/dva"] as const;

const IS_DEV_SITE = process.env.NEXT_PUBLIC_SITE_ENV === "dev";

/** robots.txt の中身（dev の組み立てでは、どこも読まないでほしいと伝える） */
export default function robots(): MetadataRoute.Robots {
  if (IS_DEV_SITE) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: [`${SITE_ORIGIN}/sitemap.xml`, ...MOVED_SITE_PATHS.map((p) => `${SITE_ORIGIN}${p}/sitemap.xml`)] };
}
