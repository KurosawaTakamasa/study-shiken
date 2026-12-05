/*
  ================================================================
  JsonLd：検索エンジン向けの「構造化データ」をページに入れる部品（AWS AI のアプリ apps/aif/src/components/JsonLd.tsx と同じ。AWS-9）
  ================================================================
  構造化データ（JSON-LD）＝ 「このページは何のサイトか」を、検索エンジンが読みやすい決まった形
  （schema.org という共通の語彙）で書いたもの。画面には何も表示されません。
  Google はこれを読んで、検索結果にサイトの名前やパンくずを正しく出すなどに使います。

  ■ dangerouslySetInnerHTML を使う理由と、安全にしている点
    <script> の中身は、React にふつうに渡すと文字が置き換えられて JSON として読めなくなるので、
    Next.js の公式ガイド（node_modules/next/dist/docs/01-app/02-guides/json-ld.md）と同じく、
    dangerouslySetInnerHTML（文字をそのまま HTML に入れる書き方）を使います。
    ここに入れるのは、このサイトのコードに書いた決まった値（記事の題名・よくある質問など）だけです。
    利用者が入力した文字は入れません（CLAUDE.md の「絶対に守るルール」7）。
    さらに念のため、「<」を < に置き換えて、中身に </script> のような文字があっても、<script> の外に出られないようにしています。

  ■ 公開の前は使わなかった部品
    CLF・SAA の共通の部品（packages/cert-ui）は、公開の前で検索に載せないため、構造化データを出していません。
    このサイトは検索に載せる（src/lib/site.ts の indexable が true）ので、CLF のアプリと同じく、このアプリの中にだけ置きました。
*/

/**
 * 構造化データを <script type="application/ld+json"> として出す。
 *
 * @param props.data schema.org の形のオブジェクト（このサイトのコードに書いた値だけを渡すこと）
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
