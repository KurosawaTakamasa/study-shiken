/*
  ================================================================
  JsonLd：検索エンジン向けの「構造化データ」をページに入れる部品（Python 3 実践試験。G検定のアプリ apps/gk/src/components/JsonLd.tsx の写し。2026-12-15 の PY-5）
  ================================================================
  構造化データ（JSON-LD）＝ 「このページは何のサイトか」を、検索エンジンが読みやすい決まった形
  （schema.org という共通の語彙）で書いたもの。画面には何も表示されません。
  Google はこれを読んで、検索結果にサイトの名前やパンくずを正しく出すなどに使います。

  ■ 公開の前は何も出さない（G検定と同じ）
    src/lib/site.ts の indexable が false の間は、すべてのページが noindex（検索に載せない）なので、
    構造化データを出しても役に立ちません。ほかの試験のサイトも、公開の前は出していませんでした（src/lib/seo.ts の説明）。
    そこで、この部品は indexable が false のあいだ何も出さず（null を返す）、公開（PY-6）で true にすると出し始めます。
    使う側（トップ・記事）は、公開の前もあとも同じように <JsonLd data={…} /> と書くだけで済みます。

  ■ dangerouslySetInnerHTML を使う理由と、安全にしている点
    <script> の中身は、React にふつうに渡すと文字が置き換えられて JSON として読めなくなるので、
    Next.js の公式ガイド（node_modules/next/dist/docs/01-app/02-guides/json-ld.md）と同じく、
    dangerouslySetInnerHTML（文字をそのまま HTML に入れる書き方）を使います。
    ここに入れるのは、このサイトのコードに書いた決まった値（記事の題名・よくある質問など）だけです。
    利用者が入力した文字は入れません（CLAUDE.md の「絶対に守るルール」7）。
    さらに念のため、「<」を < に置き換えて、中身に </script> のような文字があっても、<script> の外に出られないようにしています。
*/

import { SITE } from "@/lib/site";

/**
 * 構造化データを <script type="application/ld+json"> として出す（公開の前は何も出さない）。
 *
 * @param props.data schema.org の形のオブジェクト（このサイトのコードに書いた値だけを渡すこと）
 * @returns <script> の要素。公開の前（SITE.indexable が false）は null
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  if (!SITE.indexable) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
