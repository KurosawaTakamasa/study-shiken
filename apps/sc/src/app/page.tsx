/*
  トップページ（/）。中身は共有の部品（packages/cert-ui/src/pages/Home.tsx）で、このサイトの設定・回の一覧・よくある質問を渡す。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）。

  ■ このファイルで足したもの（AWS 認定のサイトのトップと同じ形。2026-12-05）
    共有の部品（packages/cert-ui）は AWS 認定のサイトと共有なので変えず、このサイトだけのものを、部品の外に並べています。
    1. 解説記事への案内（記事の題名は src/lib/articles.ts から読む。記事が0本の間は出さない）
       共有の部品の <main> の中には入れられないので、そのすぐ後ろに <aside>（本文を補う案内、という意味の要素）として置きます。
    2. 検索エンジン向けの構造化データ（src/lib/seo.ts）
       WebSite（このサイト）・Organization（運営者）・FAQPage（よくある質問）。
       よくある質問の構造化データは、画面に出す質問と同じ配列（src/lib/faq.ts の FAQ）から作ります
       （画面にない質問を構造化データにだけ書くのは、Google の決まりで禁止されているため）。
*/

import { homeMetadata, HomePage } from "@study-shiken/cert-ui/pages/Home";
import { LinkButton } from "@study-shiken/ui/Button";
import { Card } from "@study-shiken/ui/Card";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { ARTICLES } from "@/lib/articles";
import { FAQ } from "@/lib/faq";
import { faqJsonLd, ORGANIZATION_JSON_LD, WEBSITE } from "@/lib/seo";
import { SETS } from "@/lib/sets";
import { HOME_TITLE, SITE } from "@/lib/site";

/** 題名・説明・正規の URL・SNS のカード */
export const metadata = homeMetadata(SITE, HOME_TITLE);

/** トップページ */
export default function Home() {
  return (
    <>
      <HomePage site={SITE} sets={SETS} faq={FAQ} />

      {/* 解説記事への案内（共有のトップの部品と同じ幅・同じ見た目のカード）。記事が0本のときは、空の欄を出さない（2026-12-05 に3本を足した） */}
      {ARTICLES.length > 0 && (
        <aside
          aria-labelledby="home-articles"
          className="mx-auto w-full max-w-4xl px-4 pb-10"
        >
          <h2 id="home-articles" className="mb-3 text-lg font-bold text-navy">
            解説記事
          </h2>
          <Card>
            <ul
              className="list-disc space-y-2 pl-6"
              data-testid="home-articles"
            >
              {ARTICLES.map((a) => (
                <li key={a.slug}>
                  <Link
                    href={`/articles/${a.slug}`}
                    className="text-navy underline underline-offset-4 hover:no-underline"
                  >
                    {a.title}
                  </Link>
                </li>
              ))}
            </ul>
            <LinkButton
              href="/articles"
              variant="secondary"
              className="mt-4 w-full sm:w-auto"
            >
              解説記事の一覧へ（全{ARTICLES.length}本）
            </LinkButton>
          </Card>
        </aside>
      )}

      {/* 検索エンジン向けの構造化データ（画面には出ない） */}
      <JsonLd data={WEBSITE} />
      <JsonLd data={ORGANIZATION_JSON_LD} />
      <JsonLd data={faqJsonLd(FAQ)} />
    </>
  );
}
